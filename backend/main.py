import io
import os
import re
import json
import asyncio
import time
import smtplib
from email.message import EmailMessage
from datetime import datetime
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv
from groq import AsyncGroq, Groq

from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from docx import Document

from backend import database
from backend.agents.council_agents import interactive_mentor_agent_async

# Load .env from project root
BASE_DIR = Path(__file__).resolve().parent.parent
env_path = BASE_DIR / ".env"
load_dotenv(dotenv_path=env_path)

app = FastAPI(title="AI Project Mentor API")

allowed_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5174,http://127.0.0.1:5174"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

groq_key = os.getenv("GROQ_API_KEY", "").strip().strip('"').strip("'")
gemini_key = os.getenv("GEMINI_API_KEY", "").strip().strip('"').strip("'")

GROQ_MODELS = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
]
ACTIVE_MODEL = GROQ_MODELS[0]

FALLBACK_GROQ_MODELS = [
    "qwen/qwen3.8-27b",
    "groq/compound",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
]


@app.on_event("startup")
def sanitize_cached_error_reports():
    err_pattern = {
        "$regex": "model_decommissioned|Technical Error|Error code: 400|decommissioned|gemma2",
        "$options": "i",
    }

    if database.blueprints_col is not None:
        res = database.blueprints_col.update_many(
            {"full_thesis_report": err_pattern},
            {"$set": {"full_thesis_report": ""}},
        )
        print(f"Startup DB cleanup: reset {res.modified_count} stale/errored thesis reports.")

        stale_today_res = database.blueprints_col.update_many(
            {
                "progress.last_updated": {"$regex": "^today$", "$options": "i"},
                "progress.last_updated_at": {"$exists": False},
            },
            {"$set": {"progress.last_updated": "Pending initial update"}},
        )
        if stale_today_res.modified_count:
            print(
                f"Startup DB cleanup: normalized {stale_today_res.modified_count} legacy 'Today' progress timestamps."
            )

    if database.db is not None and "report_verifications" in database.db.list_collection_names():
        del_res = database.db["report_verifications"].delete_many({"verification": err_pattern})
        print(f"Startup DB cleanup: removed {del_res.deleted_count} errored verifications.")


if groq_key:
    async_client = AsyncGroq(api_key=groq_key, timeout=20.0)
    sync_client = Groq(api_key=groq_key, timeout=45.0)
    print(f"Groq configured successfully using key ending in: ...{groq_key[-4:]}")
else:
    async_client = None
    sync_client = None

if gemini_key:
    print(f"Gemini configured successfully using key ending in: ...{gemini_key[-4:]}")
else:
    print(f"WARNING: GEMINI_API_KEY not found in {env_path}")


def clean_output(text: str) -> str:
    if not text:
        return ""
    cleaned = re.sub(r"^[ \t]*#{1,6}[ \t]*", "", text, flags=re.MULTILINE)
    return cleaned.strip()


def _is_model_compat_error(err_msg: str) -> bool:
    low = err_msg.lower()
    return any(
        flag in low
        for flag in [
            "model_decommissioned",
            "model_not_found",
            "deprecated",
            "invalid_request_error",
            "decommissioned",
            "400",
            "404",
        ]
    )


# HIGH-SPEED ASYNC GROQ CALL WITH BOUNDED TIMEOUT & FAST FALLBACK
async def query_groq_async(
    prompt: str,
    max_tokens: int = 1200,
    fallback: str = "Unable to generate a response right now. Please try again.",
    system_prompt: str = None,
    per_model_timeout: float = 12.0,
) -> str:
    if not async_client:
        return "GROQ_API_KEY is not configured in .env. Please add a valid key and restart the backend."

    default_system = (
        "You are a senior academic project evaluator and mentor. "
        "Provide thorough, complete technical guidance without markdown hashtags. "
        "Always finish every sentence, bullet point, and reference completely. "
        "Never cut off mid-sentence or leave trailing fragments."
    )
    chosen_system = system_prompt or default_system

    models_to_try = GROQ_MODELS + [m for m in FALLBACK_GROQ_MODELS if m not in GROQ_MODELS]
    errors = []

    for model_name in models_to_try:
        try:
            response = await asyncio.wait_for(
                async_client.chat.completions.create(
                    model=model_name,
                    messages=[
                        {"role": "system", "content": chosen_system},
                        {"role": "user", "content": prompt},
                    ],
                    temperature=0.3,
                    max_tokens=max_tokens,
                ),
                timeout=per_model_timeout,
            )
            text = (response.choices[0].message.content or "").strip()
            if text:
                return clean_output(text)
        except asyncio.TimeoutError:
            err_msg = f"{model_name} timed out after {per_model_timeout}s"
            print(f"Groq async timeout: {err_msg}")
            errors.append(err_msg)
            continue
        except Exception as e:
            err_msg = f"{model_name}: {str(e)}"
            print(f"Groq async query error ({err_msg})")
            errors.append(err_msg)
            if _is_model_compat_error(str(e)):
                continue
            continue

    detail = errors[-1] if errors else "No compatible Groq model responded."
    return f"{fallback}\n\nDetails: {detail}"


# SYNC GROQ CALL HELPER FOR LONG MANUSCRIPTS
def query_groq_sync(
    prompt: str,
    max_tokens: int = 8000,
    fallback: str = "Report compiled successfully.",
) -> str:
    if not sync_client:
        return fallback

    models_to_try = GROQ_MODELS + [m for m in FALLBACK_GROQ_MODELS if m not in GROQ_MODELS]
    last_err = "No compatible Groq model available."

    for model_name in models_to_try:
        try:
            response = sync_client.chat.completions.create(
                model=model_name,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a university academic project evaluator. "
                            "Write complete, thorough academic reports without markdown hashtags. "
                            "Do NOT wrap package names or technologies in single backticks. "
                            "Complete every section and reference entry in full."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.3,
                max_tokens=max_tokens,
            )
            text = (response.choices[0].message.content or "").strip()
            if text:
                return clean_output(text)
        except Exception as e:
            last_err = str(e)
            if _is_model_compat_error(last_err):
                print(f"Skipping unsupported model {model_name}: {last_err}")
                continue
            print(f"Groq sync query error ({model_name}): {e}")
            continue

    return f"{fallback}\n\nTechnical Error: {last_err}"


# DOMAIN DETECTOR
async def detect_project_domain_async(name: str, problem: str) -> str:
    prompt = f"""
Identify the engineering domain (2-3 words) for this project:
Project: {name}
Problem: {problem[:200]}
Reply ONLY with the domain name (e.g., Computer Vision, FinTech, EdTech, Healthcare AI, IoT Systems).
"""
    res = await query_groq_async(prompt, max_tokens=40, fallback="Applied Software Engineering")
    clean = res.replace('"', "").replace("'", "").replace(".", "").strip()
    return clean if clean else "Applied Software Engineering"


# AGENTS
async def run_idea_agent_async(name: str, problem: str, domain: str) -> str:
    prompt = f"""
You are an Academic Project Evaluator. Explain everything in simple, everyday language, with clear and complete detail.
Do NOT use markdown hashtags (#). Use only the exact bold headings below and finish every sentence completely:

Project Name: {name}
Problem: {problem}
Domain: {domain}

**1. Is this a good academic project?**
Provide a clear, complete explanation of whether this is a strong university project, assessing technical depth, feasibility, and academic merit.

**2. What problem does it solve?**
Explain the real-world difficulty or inefficiency this project fixes, and why existing or traditional methods fall short.

**3. Who will use it?**
List and describe the primary end-users, student groups, and administrative stakeholders who benefit from this system.

**4. What can make the project innovative?**
Describe at least 3 distinct, practical ideas or features that make this project stand out.
"""
    return await query_groq_async(prompt, max_tokens=1600)


async def run_scope_agent_async(name: str, problem: str) -> str:
    prompt = f"""
You are an AI Project Scope Agent. Define the boundaries of this project clearly and completely.
Do NOT use markdown hashtags (#). Use only the exact bold headings below and finish every point cleanly:

Project Name: {name}
Problem: {problem}

**1. Project Objective**
State the clear, measurable primary goals of the project.

**2. 5 Important Features**
Detail 5 essential core features:
- **Feature 1**: Description, functionality, and user interaction.
- **Feature 2**: Description, functionality, and user interaction.
- **Feature 3**: Description, functionality, and user interaction.
- **Feature 4**: Description, functionality, and user interaction.
- **Feature 5**: Description, functionality, and user interaction.

**3. Project Scope**
Detail the technical workflows, modules, data pipelines, and user flows included in the system.

**4. What Should Not Be Included**
State at least 3 items intentionally out of scope to prevent scope creep.

**5. Expected Output**
List the runnable modules, UI screens, database tables/collections, and documentation deliverables.
"""
    return await query_groq_async(prompt, max_tokens=1600)


async def run_technology_agent_async(name: str, domain: str, problem: str) -> str:
    prompt = f"""
You are a Technology Selection Agent. Recommend practical, modern technologies for this project.
Explain each choice clearly in simple terms and finish every sentence completely.
Do NOT use markdown hashtags (#).

Student Project: {name}
Domain: {domain}
Problem: {problem}

Format your response strictly following this structure:
- **Programming Language**: [Recommended Language] - **Why it is useful**: [Clear explanation in simple terms]
- **AI/ML Technology**: [Recommended AI Model / Tool / Library] - **Why it is useful**: [Clear explanation in simple terms]
- **Database**: [Recommended Database] - **Why it is useful**: [Clear explanation in simple terms]
- **Backend**: [Recommended Backend Framework] - **Why it is useful**: [Clear explanation in simple terms]
- **Frontend**: [Recommended Frontend Framework] - **Why it is useful**: [Clear explanation in simple terms]
- **Deployment Platform**: [Recommended Hosting Platform] - **Why it is useful**: [Clear explanation in simple terms]
"""
    return await query_groq_async(prompt, max_tokens=1600)


async def run_planning_agent_async(name: str, duration_months: int, problem: str) -> str:
    prompt = f"""
You are an Academic Project Planning Agent. Create a clear project roadmap across {duration_months} months.
Finish every sentence completely and do NOT use markdown hashtags (#).

Project Name: {name}
Duration: {duration_months} Months
Problem: {problem}

Divide the roadmap across Month 1 through Month {duration_months}. Format every month as follows:

**Month [N]: [Phase Name]**
- **Task**: Key development tasks covering UI, backend services, or AI integration.
- **Expected Output**: Concrete deliverables completed by the end of this month.
- **Testing & Verification**: Exact checks and tests performed during this phase.

Ensure the final month includes end-to-end integration testing and complete academic documentation.
"""
    return await query_groq_async(prompt, max_tokens=1800)


async def run_risk_agent_async(name: str, domain: str, duration_months: int) -> str:
    prompt = f"""
Identify technical risks and actionable mitigations for: {name} ({domain}, {duration_months} Months).
Complete every sentence in full without cutting off. Do NOT use markdown hashtags (#).

**1. Technical Risks & Failure Points**
- **Risk 1 (API & Service Limits)**: Clear failure scenario and impact.
- **Risk 2 (Data Consistency & Storage)**: Clear failure scenario and impact.
- **Risk 3 (Model Latency & Hallucination)**: Clear failure scenario and impact.

**2. Execution & Timeline Risks**
- **Risk 4 (Scope Creep)**: Clear deadline risk and impact.
- **Risk 5 (Integration Bottlenecks)**: Clear development bottleneck and impact.

**3. Actionable Mitigation Protocols**
- **Mitigation 1**: Service limits solution.
- **Mitigation 2**: Data backup/recovery protocol.
- **Mitigation 3**: AI latency/fallback guardrail.
- **Mitigation 4**: Timeline recovery strategy.
"""
    return await query_groq_async(prompt, max_tokens=1500)


async def run_thesis_outline_agent_async(name: str) -> str:
    prompt = f"""
Return ONLY the 14 numbered section titles and a brief 1-line checklist item for '{name}'.
Do NOT write long paragraphs or essays. Strictly 14 numbered items (1 to 14):
1. Abstract — Concise summary of {name} and key outcomes.
2. Introduction — Background, motivation, and project context.
3. Problem Statement — Core problem and limitations of existing solutions.
4. Objectives — Specific goals and deliverables of the project.
5. Literature Review — Related work, existing systems, and research gaps.
6. Methodology — Step-by-step development and engineering workflow.
7. System Architecture — High-level modules, data flow, and system design.
8. Technologies — Programming languages, frameworks, tools, and databases.
9. Implementation — Core feature logic, APIs, and UI integration.
10. Testing & Validation — Test cases, edge cases, and accuracy/performance checks.
11. Results & Discussions — Key outputs, evaluation metrics, and trade-offs.
12. Future Scope — Planned upgrades and future enhancements.
13. Conclusion — Final summary of achievements and takeaways.
14. References — Books, research papers, documentation, and sources used.
"""
    return await query_groq_async(prompt, max_tokens=650)


def run_full_thesis_agent(name: str, domain: str, problem: str = "") -> str:
    prompt = f"""
You are a Senior Academic Thesis Director.
Write a complete, formal 14-Section academic thesis manuscript for:
Project Title: {name}
Domain: {domain}
Problem: {problem}

You MUST write out ALL 14 numbered sections completely without cutting off any section or reference:
**1. Abstract**
**2. Introduction**
**3. Problem Statement**
**4. Objectives**
**5. Literature Review**
**6. Methodology**
**7. System Architecture**
**8. Technologies**
**9. Implementation**
**10. Testing & Validation**
**11. Results & Discussions**
**12. Future Scope**
**13. Conclusion**
**14. References**
List complete books, papers, and documentation as sub-bullet points under section 14 (e.g., * Author (Year). Title. Publisher/Source.).
CRITICAL CONSTRAINT: Do NOT number references as 15, 16, 17... The final section must remain numbered 14.

Do NOT use markdown hashtags (#). Provide clear, complete academic paragraphs for every section.
"""
    return query_groq_sync(prompt, max_tokens=8000)


# CANVAS
class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        if self._pageNumber == 1:
            return

        self.saveState()
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#64748B"))

        self.drawString(54, 750, "PROJECT BLUEPRINT & SPECIFICATION")
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(54, 742, 558, 742)

        self.line(54, 50, 558, 50)
        self.setFont("Helvetica", 8)
        self.drawString(54, 38, "Academic Project Mentor — Official Specification Document")
        self.drawRightString(558, 38, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()


# SCHEMAS
class RegisterSchema(BaseModel):
    username: str
    email: str
    password: str
    role: str = "Student"


class LoginSchema(BaseModel):
    email: str
    password: str
    role: str = ""


class BlueprintCreateRequest(BaseModel):
    name: str
    domain: str = ""
    duration_months: int = 3
    problem_statement: str
    user_email: str


class MentorChatRequest(BaseModel):
    project_name: str
    context: str = ""
    query: str
    mode: str = "general"


class EnhanceIdeaRequest(BaseModel):
    raw_idea: str
    level: str = "Beginner"


class VivaPrepRequest(BaseModel):
    project_name: str
    domain: str = "Computer Science"
    problem: str = ""
    tech_stack: str = ""


class FacultyReviewSchema(BaseModel):
    project_name: str
    status: str
    comments: str


class ResubmitBlueprintRequest(BaseModel):
    project_name: str
    student_note: str = ""


class DynamicQuestionsRequest(BaseModel):
    name: str
    idea: str
    level: str


class FacultySummaryRequest(BaseModel):
    name: str
    problem: str
    idea_eval: str
    scope_def: str


class StudentProgressUpdate(BaseModel):
    project_name: str
    user_email: str
    completion_percentage: int
    current_phase: str
    notes: str = ""


class VivaGradingSchema(BaseModel):
    project_name: str
    student_email: str
    faculty_email: str
    architecture_score: int
    code_execution_score: int
    presentation_score: int
    viva_qa_score: int
    total_score: int
    verdict: str
    examiner_remarks: str


class AnnouncementSchema(BaseModel):
    title: str
    content: str
    tag: str = "General"
    faculty_name: str


class ReportVerificationRequest(BaseModel):
    project_name: str
    manuscript_text: str


class ThesisCommentRequest(BaseModel):
    project_name: str
    faculty_email: str
    section: str
    comment: str


class MentorAssignRequest(BaseModel):
    project_name: str
    guide_name: str
    guide_email: str


class MentorUnassignRequest(BaseModel):
    project_name: str
    guide_email: str = ""


class BiWeeklyLogRequest(BaseModel):
    project_name: str
    student_email: str
    log_summary: str
    blockers: str = ""
    hours_spent: int


class GuideApprovalRequest(BaseModel):
    project_name: str
    log_index: int
    status: str
    guide_notes: str


class PitfallRequest(BaseModel):
    project_name: str
    domain: str
    problem: str


class FullThesisUpdateSchema(BaseModel):
    project_name: str
    report: str


class ProjectTeamUpdateSchema(BaseModel):
    project_name: str
    team_members: list


class TeamInviteEmailRequest(BaseModel):
    project_name: str
    invited_by: str = "Team Lead"
    member_name: str
    member_email: str
    role: str = "Contributor"
    split: int = 25


class ThesisPdfExportRequest(BaseModel):
    project_name: str
    manuscript_text: str = ""
    domain: str = ""
    duration_months: int = 3


def _safe_find_blueprint(project_name: str, timeout_sec: float = 2.0):
    cleaned = (project_name or "").strip()
    if not cleaned or database.blueprints_col is None:
        return None
    try:
        query = {
            "$or": [
                {"project_details.name": {"$regex": f"^{re.escape(cleaned)}$", "$options": "i"}},
                {"name": {"$regex": f"^{re.escape(cleaned)}$", "$options": "i"}},
            ]
        }
        return database.blueprints_col.find_one(query, max_time_ms=int(timeout_sec * 1000))
    except Exception as e:
        print(f"Blueprint lookup skipped/timed out: {e}")
        return None


@app.put("/api/project/full-thesis")
def save_edited_full_thesis(req: FullThesisUpdateSchema):
    query = {
        "project_details.name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}
    }
    res = database.blueprints_col.update_one(
        query,
        {"$set": {"full_thesis_report": req.report}}
    )
    if res.matched_count == 0:
        database.blueprints_col.update_one(
            {"name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
            {"$set": {"full_thesis_report": req.report}}
        )
    return {"success": True, "message": "Thesis saved."}


@app.put("/api/project/team")
def update_project_team(req: ProjectTeamUpdateSchema):
    query = {
        "$or": [
            {"project_details.name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
            {"name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
        ]
    }
    if database.blueprints_col is not None:
        database.blueprints_col.update_one(
            query,
            {"$set": {"team_members": req.team_members, "team": req.team_members}},
        )
    return {"success": True, "message": "Team members updated."}


@app.post("/api/project/team/notify")
def notify_team_member(req: TeamInviteEmailRequest):
    to_email = (req.member_email or "").strip().lower()
    if not to_email:
        return {"success": True, "email_sent": False}

    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587") or 587)
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()
    smtp_from = os.getenv("SMTP_FROM", smtp_user).strip()

    if not smtp_host or not smtp_user or not smtp_pass:
        print(f"Team invite recorded for {to_email} on project '{req.project_name}' (SMTP not set in .env).")
        return {"success": True, "email_sent": False}

    msg = EmailMessage()
    msg["Subject"] = f"Invited to Project: {req.project_name}"
    msg["From"] = smtp_from
    msg["To"] = to_email
    msg.set_content(
        f"Hello {req.member_name},\n\n"
        f"{req.invited_by} added you to the project \"{req.project_name}\" "
        f"as {req.role} ({req.split}% contribution split).\n\n"
        f"Sign in to the AI Project Mentor portal with {to_email} to view the project."
    )

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=8) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        return {"success": True, "email_sent": True}
    except Exception as e:
        print(f"Failed to send invite email to {to_email}: {e}")
        return {"success": True, "email_sent": False}


# AUTH
@app.post("/api/auth/register")
@app.post("/register")
async def register_user(req: RegisterSchema):
    if database.users_col is None:
        raise HTTPException(status_code=500, detail="Database not connected.")

    email_clean = req.email.strip().lower()
    existing = database.users_col.find_one({"email": email_clean})
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    new_user = {
        "username": req.username.strip(),
        "email": email_clean,
        "password": req.password,
        "role": req.role,
    }
    database.users_col.insert_one(new_user)

    return {
        "success": True,
        "user": {
            "username": new_user["username"],
            "email": new_user["email"],
            "role": new_user["role"],
        },
    }


@app.post("/api/auth/login")
@app.post("/login")
async def login_user(req: LoginSchema):
    if database.users_col is None:
        raise HTTPException(status_code=500, detail="Database not connected.")

    email_clean = req.email.strip().lower()
    user = database.users_col.find_one({"email": email_clean})
    if not user:
        raise HTTPException(
            status_code=404,
            detail="No account found. Create account first.",
        )
    if user.get("password") != req.password:
        raise HTTPException(status_code=401, detail="Invalid password. Please try again.")

    actual_role = (user.get("role") or "Student").strip()
    requested_role = (req.role or "").strip()
    if requested_role and actual_role.lower() != requested_role.lower():
        raise HTTPException(
            status_code=403,
            detail=f"This email is registered as a {actual_role} account. Please use the {actual_role} Sign In portal.",
        )

    return {
        "success": True,
        "user": {
            "username": user.get("username", "Student"),
            "email": user.get("email"),
            "role": actual_role,
        },
    }


# FAST BLUEPRINT GENERATION
@app.post("/api/generate-blueprint")
async def generate_blueprint(req: BlueprintCreateRequest):
    try:
        p_name = req.name.strip() or f"{req.problem_statement[:25]} Platform"
        p_months = int(req.duration_months) if req.duration_months else 3
        p_prob = req.problem_statement.strip()

        raw_domain = req.domain.strip() if req.domain else ""
        if not raw_domain or raw_domain.lower() in ["auto-detect", "none", "string"]:
            p_domain = await detect_project_domain_async(p_name, p_prob)
        else:
            p_domain = raw_domain

        idea_task = run_idea_agent_async(p_name, p_prob, p_domain)
        scope_task = run_scope_agent_async(p_name, p_prob)
        tech_task = run_technology_agent_async(p_name, p_domain, p_prob)
        plan_task = run_planning_agent_async(p_name, p_months, p_prob)
        risk_task = run_risk_agent_async(p_name, p_domain, p_months)
        thesis_task = run_thesis_outline_agent_async(p_name)

        idea_eval, scope_def, tech_stack, planning, risk_eval, thesis_outline = await asyncio.gather(
            idea_task, scope_task, tech_task, plan_task, risk_task, thesis_task
        )

        blueprint = {
            "user_email": req.user_email.strip().lower(),
            "name": p_name,
            "approval_status": "Pending Review",
            "project_details": {
                "name": p_name,
                "domain": p_domain,
                "duration_months": p_months,
                "problem_statement": p_prob,
                "preferred_tech": "AI Recommended Stack",
            },
            "idea_evaluation": idea_eval,
            "scope_definition": scope_def,
            "technology_stack": tech_stack,
            "time_planning": planning,
            "risk_assessment": risk_eval,
            "thesis_format": thesis_outline,
            "full_thesis_report": "",
            "timeline_milestones": planning,
            "documentation_plan": thesis_outline,
            "faculty_feedback": "",
            "team_members": [],
        }

        database.save_blueprint(blueprint)
        blueprint.pop("_id", None)
        return blueprint
    except Exception as e:
        print(f"Generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# FACULTY AI EXECUTIVE SUMMARY
@app.post("/api/faculty/summarize")
async def summarize_blueprint_for_faculty(req: FacultySummaryRequest):
    prompt = f"""
You are an Academic Review Assistant. Faculty professors do not have time to read long blueprints.
Summarize this project blueprint in crisp, complete points:
Project Name: {req.name}
Problem: {req.problem[:300]}
Idea Feasibility: {req.idea_eval[:400]}
Scope: {req.scope_def[:400]}

Format strictly as these 4 bullet points (max 2 clear sentences each, finished completely):
- **Project Core**: What the system builds and its exact functionality.
- **Academic Feasibility**: Practicality for semester completion and engineering depth.
- **Key Innovation**: The primary standout technical feature.
- **Faculty Recommendation**: Suggested verdict (Approve or Revise) with one clear justification.
"""
    summary = await query_groq_async(prompt, max_tokens=500)
    return {"summary": summary}


# FULL THESIS GENERATION
@app.get("/api/project/full-thesis")
def get_or_generate_full_thesis(project_name: str):
    query = {
        "project_details.name": {"$regex": f"^{re.escape(project_name.strip())}$", "$options": "i"}
    }
    blueprint = database.blueprints_col.find_one(query)
    if not blueprint:
        raise HTTPException(status_code=404, detail="Project not found.")

    existing_report = blueprint.get("full_thesis_report", "")
    if existing_report and not any(
        k in str(existing_report)
        for k in ["model_decommissioned", "Technical Error", "Error code: 400", "decommissioned"]
    ):
        return {"report": existing_report}

    det = blueprint.get("project_details", {})
    report = run_full_thesis_agent(
        det.get("name", project_name),
        det.get("domain", "Computer Engineering"),
        det.get("problem_statement", ""),
    )

    if not any(
        k in str(report)
        for k in ["model_decommissioned", "Technical Error", "Error code: 400", "decommissioned"]
    ):
        database.blueprints_col.update_one(query, {"$set": {"full_thesis_report": report}})
    return {"report": report}


@app.get("/api/user/history")
async def get_user_history(email: str):
    email_clean = email.strip().lower()
    query = {
        "$or": [
            {"user_email": email_clean},
            {"team_members.email": {"$regex": f"^{re.escape(email_clean)}$", "$options": "i"}},
        ]
    }
    projects = list(database.blueprints_col.find(query, {"_id": 0}))
    return projects


@app.delete("/api/project/{project_name}")
async def delete_project(project_name: str, email: str):
    query = {
        "user_email": email.strip().lower(),
        "project_details.name": {"$regex": f"^{re.escape(project_name.strip())}$", "$options": "i"},
    }
    result = database.blueprints_col.delete_one(query)
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found.")
    return {"success": True, "message": "Project deleted successfully."}


@app.post("/api/project/generate-questions")
async def generate_project_questions(req: DynamicQuestionsRequest):
    prompt = f"""
Generate exactly 3 relevant Multiple Choice Questions for an engineering student project based on:
Project Name: {req.name}
Project Idea: {req.idea}
Target Skill Level: {req.level}

Format response STRICTLY as valid JSON matching this structure without Markdown wraps:
{{
  "questions": [
    {{
      "id": "q1",
      "question": "Clear question here?",
      "options": ["Option A", "Option B", "Option C"]
    }},
    {{
      "id": "q2",
      "question": "Clear question here?",
      "options": ["Option A", "Option B", "Option C"]
    }},
    {{
      "id": "q3",
      "question": "Clear question here?",
      "options": ["Option A", "Option B", "Option C"]
    }}
  ]
}}
"""
    raw_json = await query_groq_async(prompt, max_tokens=700)
    try:
        clean_json = re.sub(r"^```json\s*|\s*```$", "", raw_json.strip(), flags=re.MULTILINE)
        return json.loads(clean_json)
    except Exception:
        if req.level == "Intermediate":
            return {
                "questions": [
                    {
                        "id": "q_users",
                        "question": "Which specific user roles need dedicated access in your system?",
                        "options": [
                            "Two distinct roles: Standard User and Administrator / Reviewer",
                            "Multi-tier roles: Students, Teachers/Mentors, and Super-Admins",
                            "Public visitors with optional authenticated member privileges",
                        ],
                    },
                    {
                        "id": "q_problem",
                        "question": "What existing bottleneck does your project address most effectively?",
                        "options": [
                            "Scattered data across chat apps, spreadsheets, and emails",
                            "High latency and lack of real-time visibility in daily tracking",
                            "Lack of automated checks, reporting, and structured validation",
                        ],
                    },
                    {
                        "id": "q_features",
                        "question": "What primary interactive capability will your platform deliver?",
                        "options": [
                            "Automated status workflows with live analytical dashboards",
                            "Role-based approvals, feedback forms, and file verification",
                            "Intelligent search engine with history logs and data export",
                        ],
                    },
                ]
            }
        elif req.level == "Advanced":
            return {
                "questions": [
                    {
                        "id": "q_problem",
                        "question": "What core engineering challenge does your problem statement target?",
                        "options": [
                            "Managing high-frequency data updates with zero inconsistency",
                            "Integrating automated decision logic and recommendation pipelines",
                            "Ensuring secure cross-platform data synchronization and export",
                        ],
                    },
                    {
                        "id": "q_features",
                        "question": "Which advanced capability should be prioritized in the MVP?",
                        "options": [
                            "Real-time data synchronization with instant status reflection",
                            "Automated insights, summary generation, and metric reporting",
                            "Role-guarded audit trails, activity logging, and PDF/Excel reports",
                        ],
                    },
                    {
                        "id": "q_innovation",
                        "question": "What key innovation will make this capstone stand out during viva defense?",
                        "options": [
                            "Smart recommendation / AI assistant embedded in the workflow",
                            "Clean modular service architecture with automated health checks",
                            "End-to-end responsive design with offline caching support",
                        ],
                    },
                ]
            }
        return {
            "questions": [
                {
                    "id": "q_users",
                    "question": "Who are the primary target users for this project?",
                    "options": [
                        "College students and campus faculty",
                        "General public / everyday consumers",
                        "Small businesses and administrative staff",
                    ],
                },
                {
                    "id": "q_problem",
                    "question": "What is the main problem your application focuses on solving?",
                    "options": [
                        "Automating manual paperwork and repetitive tasks",
                        "Providing quick access to resources, notes, or records",
                        "Improving communication, alerts, and tracking between people",
                    ],
                },
                {
                    "id": "q_features",
                    "question": "Which core feature is essential to launch your project?",
                    "options": [
                        "User dashboard with search, filters, and detail views",
                        "Instant alert notifications, status updates, and reminders",
                        "Secure file, image, or document submission and storage",
                    ],
                },
            ]
        }


@app.get("/api/faculty/blueprints")
async def get_all_blueprints():
    projects = list(database.blueprints_col.find({}, {"_id": 0}))
    return projects


@app.post("/api/faculty/review")
async def submit_faculty_review(rev: FacultyReviewSchema):
    query = {
        "project_details.name": {"$regex": f"^{re.escape(rev.project_name.strip())}$", "$options": "i"}
    }
    update = {"$set": {"approval_status": rev.status, "faculty_feedback": rev.comments}}
    result = database.blueprints_col.update_one(query, update)
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found.")
    return {"success": True, "message": "Evaluation recorded."}


@app.post("/api/student/resubmit")
async def resubmit_blueprint_for_review(req: ResubmitBlueprintRequest):
    if database.blueprints_col is None:
        raise HTTPException(status_code=500, detail="Database not connected.")

    cleaned_name = (req.project_name or "").strip()
    if not cleaned_name:
        raise HTTPException(status_code=400, detail="Project name is required.")

    query = {
        "$or": [
            {"project_details.name": {"$regex": f"^{re.escape(cleaned_name)}$", "$options": "i"}},
            {"name": {"$regex": f"^{re.escape(cleaned_name)}$", "$options": "i"}},
        ]
    }
    update = {
        "$set": {
            "approval_status": "Pending Review",
            "student_resubmission_note": (req.student_note or "").strip(),
            "resubmitted_at": datetime.now().strftime("%b %d, %Y • %I:%M %p"),
        }
    }
    result = database.blueprints_col.update_one(query, update)
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found.")

    return {
        "success": True,
        "approval_status": "Pending Review",
        "message": "Project resubmitted for faculty review.",
    }


@app.post("/api/student/update-progress")
async def update_student_progress(req: StudentProgressUpdate):
    now = datetime.now()
    formatted_date = now.strftime("%b %d, %Y")
    iso_timestamp = now.isoformat()
    query = {
        "user_email": req.user_email.strip().lower(),
        "project_details.name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"},
    }
    update = {
        "$set": {
            "progress.completion_percentage": req.completion_percentage,
            "progress.current_phase": req.current_phase,
            "progress.notes": req.notes,
            "progress.last_updated": formatted_date,
            "progress.last_updated_at": iso_timestamp,
        }
    }
    if database.blueprints_col is not None:
        database.blueprints_col.update_one(query, update)
    return {
        "success": True,
        "message": "Progress updated successfully.",
        "last_updated": formatted_date,
        "last_updated_at": iso_timestamp,
    }


@app.post("/api/faculty/viva-grading")
async def submit_viva_grading(req: VivaGradingSchema):
    if database.db is not None:
        database.db["viva_scores"].update_one(
            {"project_name": req.project_name, "student_email": req.student_email},
            {"$set": req.dict()},
            upsert=True,
        )
    return {"success": True, "message": "Viva grading saved."}


@app.get("/api/faculty/viva-scores")
async def get_viva_scores():
    if database.db is not None:
        return list(database.db["viva_scores"].find({}, {"_id": 0}))
    return []


@app.post("/api/faculty/announcements")
async def create_announcement(req: AnnouncementSchema):
    doc = req.dict()
    doc["created_at"] = datetime.now().strftime("%b %d, %Y • %I:%M %p")
    doc["timestamp"] = int(time.time() * 1000)
    if database.db is not None:
        database.db["announcements"].insert_one(doc)
        doc.pop("_id", None)
    return {"success": True, "message": "Notice posted."}


@app.get("/api/announcements")
async def get_announcements():
    if database.db is not None:
        items = list(database.db["announcements"].find({}, {"_id": 0}))
        items.sort(key=lambda x: x.get("timestamp", 0), reverse=True)
        return items
    return []


@app.post("/api/faculty/thesis-comment")
async def add_thesis_comment(req: ThesisCommentRequest):
    query = {
        "$or": [
            {
                "project_details.name": {
                    "$regex": f"^{re.escape(req.project_name.strip())}$",
                    "$options": "i",
                }
            },
            {"name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
        ]
    }
    comment_data = {
        "faculty_email": req.faculty_email,
        "section": req.section,
        "comment": req.comment,
        "created_at": datetime.now().strftime("%b %d, %Y • %I:%M %p"),
    }
    if database.blueprints_col is not None:
        database.blueprints_col.update_one(query, {"$push": {"thesis_comments": comment_data}})
    return {"success": True, "message": "Feedback saved."}


@app.post("/api/faculty/verify-report")
async def verify_thesis_report(req: ReportVerificationRequest):
    prompt = f"""
You are an Academic Examination Board Verifier. Check this university student report text:
Project: {req.project_name}
Text: {req.manuscript_text[:3500]}

Evaluate and return strictly 4 complete points:
- **Structural Completeness**: Are major sections (Abstract, Problem, Tech, Testing) covered?
- **Originality & Novelty Check**: Assess if content looks genuine or boilerplate.
- **Citation & References Quality**: Evaluate academic referencing.
- **Verification Score**: Provide an estimated compliance score (e.g., 88/100) and recommendation (Accepted / Resubmit).
"""
    result = await query_groq_async(prompt, max_tokens=800)
    return {"verification": result}


@app.post("/api/mentor/chat")
async def mentor_chat(req: MentorChatRequest):
    try:
        raw_reply = await interactive_mentor_agent_async(
            project_name=req.project_name,
            context=req.context,
            query=req.query,
            mode=req.mode,
        )
        reply = clean_output(raw_reply) or "Could not generate a response right now. Please try again."
        return {"reply": reply}
    except asyncio.TimeoutError:
        return {
            "reply": "The AI Mentor took too long to respond (timed out after 22s). Please try again or check your Gemini API quota."
        }
    except Exception as e:
        print(f"Mentor chat error: {e}")
        return {"reply": f"AI Mentor error: {str(e)}"}


@app.post("/api/ai/enhance-idea")
async def enhance_project_idea(req: EnhanceIdeaRequest):
    prompt = f"""
You are an Academic Project Research Director.
A student provided this raw project idea/formulation:
"{req.raw_idea}"

Target Student Skill Level: {req.level}

Transform this raw idea into a university-grade academic project specification.
Return strictly valid JSON with this exact schema (no markdown formatting fences):
{{
  "suggested_title": "Short innovative project name (2-4 words)",
  "suggested_domain": "Domain (e.g. Healthcare AI, Cloud Security, FinTech, Distributed Systems, Computer Vision, IoT)",
  "refined_problem_statement": "2-3 crisp, complete sentences describing the core problem, limitations of current methods, and proposed approach.",
  "key_innovations": [
    "Key innovation factor 1",
    "Key innovation factor 2",
    "Key innovation factor 3"
  ],
  "target_beneficiaries": "Who interacts with and benefits from this system"
}}
"""
    res = await query_groq_async(prompt, max_tokens=900)
    cleaned = res.replace("```json", "").replace("```", "").strip()
    try:
        data = json.loads(cleaned)
    except Exception:
        json_match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if json_match:
            try:
                data = json.loads(json_match.group(0))
            except Exception:
                data = {
                    "suggested_title": f"{req.raw_idea[:25]} System",
                    "suggested_domain": "Applied Software Engineering",
                    "refined_problem_statement": req.raw_idea,
                    "key_innovations": [
                        "Automated Architecture",
                        "Real-time Verification",
                        "Modular APIs",
                    ],
                    "target_beneficiaries": "University Students & Faculty",
                }
        else:
            data = {
                "suggested_title": f"{req.raw_idea[:25]} System",
                "suggested_domain": "Applied Software Engineering",
                "refined_problem_statement": req.raw_idea,
                "key_innovations": [
                    "Automated Architecture",
                    "Real-time Verification",
                    "Modular APIs",
                ],
                "target_beneficiaries": "University Students & Faculty",
            }
    return data


@app.post("/api/ai/viva-prep")
async def generate_viva_prep(req: VivaPrepRequest):
    prompt = f"""
You are a Senior University External Viva Examiner.
Prepare a simulated Viva Defense Q&A packet strictly for this project:
Project Name: {req.project_name}
Domain: {req.domain}
Problem Statement: {req.problem[:400]}
Tech Stack: {req.tech_stack[:300]}

Generate 5 complete viva defense questions and full model answers grounded only in this project. Do NOT use markdown hashtags (# or ##):

**Viva Defense Simulation: 5 Key Examiner Questions & Model Answers**

**Question 1: [Tough technical question]**
- **Examiner Focus**: [What the examiner is testing]
- **Model Defense Answer**: [Complete answer with technical detail]

**Question 2: [Question]**
- **Examiner Focus**: [...]
- **Model Defense Answer**: [...]

**Question 3: [Question]**
- **Examiner Focus**: [...]
- **Model Defense Answer**: [...]

**Question 4: [Question]**
- **Examiner Focus**: [...]
- **Model Defense Answer**: [...]

**Question 5: [Question]**
- **Examiner Focus**: [...]
- **Model Defense Answer**: [...]
"""
    result = await query_groq_async(prompt, max_tokens=2200)
    return {"viva_simulation": result}


@app.post("/api/mentor/assign")
async def assign_mentor(req: MentorAssignRequest):
    if database.blueprints_col is None:
        raise HTTPException(status_code=500, detail="Database not connected.")
    query = {
        "project_details.name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}
    }
    result = database.blueprints_col.update_one(
        query,
        {
            "$set": {
                "assigned_guide": {
                    "guide_name": req.guide_name,
                    "guide_email": req.guide_email.strip().lower(),
                    "status": "Assigned",
                }
            }
        },
    )
    if result.matched_count == 0:
        database.blueprints_col.update_one(
            {"name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
            {
                "$set": {
                    "assigned_guide": {
                        "guide_name": req.guide_name,
                        "guide_email": req.guide_email.strip().lower(),
                        "status": "Assigned",
                    }
                }
            },
        )
    return {"success": True, "message": "Guide assigned."}


@app.post("/api/mentor/unassign")
async def unassign_mentor(req: MentorUnassignRequest):
    if database.blueprints_col is None:
        raise HTTPException(status_code=500, detail="Database not connected.")
    query = {
        "$or": [
            {"project_details.name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
            {"name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
        ]
    }
    database.blueprints_col.update_one(query, {"$unset": {"assigned_guide": ""}})
    return {"success": True, "message": "Mentee removed from assigned list."}


@app.post("/api/student/submit-log")
async def submit_biweekly_log(req: BiWeeklyLogRequest):
    if database.blueprints_col is None:
        raise HTTPException(status_code=500, detail="Database not connected.")
    query = {
        "project_details.name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}
    }
    log_entry = {
        "summary": req.log_summary,
        "blockers": req.blockers,
        "hours_spent": req.hours_spent,
        "status": "Pending Guide Approval",
        "guide_notes": "",
        "timestamp": datetime.now().strftime("%b %d, %Y • %I:%M %p"),
    }
    result = database.blueprints_col.update_one(query, {"$push": {"mentor_logs": log_entry}})
    if result.matched_count == 0:
        database.blueprints_col.update_one(
            {"name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
            {"$push": {"mentor_logs": log_entry}},
        )
    return {"success": True, "message": "Log submitted to mentor."}


@app.post("/api/mentor/verify-log")
async def verify_biweekly_log(req: GuideApprovalRequest):
    if database.blueprints_col is None:
        raise HTTPException(status_code=500, detail="Database not connected.")
    query = {
        "project_details.name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}
    }
    result = database.blueprints_col.update_one(
        query,
        {
            "$set": {
                f"mentor_logs.{req.log_index}.status": req.status,
                f"mentor_logs.{req.log_index}.guide_notes": req.guide_notes,
            }
        },
    )
    if result.matched_count == 0:
        database.blueprints_col.update_one(
            {"name": {"$regex": f"^{re.escape(req.project_name.strip())}$", "$options": "i"}},
            {
                "$set": {
                    f"mentor_logs.{req.log_index}.status": req.status,
                    f"mentor_logs.{req.log_index}.guide_notes": req.guide_notes,
                }
            },
        )
    return {"success": True, "message": "Log evaluation recorded."}


@app.post("/api/projects/pitfalls")
async def get_project_pitfalls(req: PitfallRequest):
    prompt = f"""
You are a Senior Academic Project Evaluator.
Identify the 2 most common technical mistakes or architectural pitfalls in '{req.domain}' projects like '{req.project_name}'.
Explain why students face revisions on this concept and how to pass review cleanly.
Keep it strictly to 2 complete bullet points. Plain text, no hashtags.
"""
    result = await query_groq_async(prompt, max_tokens=450)
    return {"pitfalls": result}


# EXPORT PDF
@app.get("/api/export/pdf")
async def export_blueprint_pdf(project_name: str):
    query = {
        "project_details.name": {"$regex": f"^{re.escape(project_name.strip())}$", "$options": "i"}
    }
    blueprint = database.blueprints_col.find_one(query, {"_id": 0})
    if not blueprint:
        raise HTTPException(status_code=404, detail=f"Blueprint for '{project_name}' not found.")

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=letter, leftMargin=54, rightMargin=54, topMargin=64, bottomMargin=64
    )
    styles = getSampleStyleSheet()

    cover_inst_style = ParagraphStyle(
        "CoverInst",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        alignment=1,
        textColor=colors.HexColor("#1E3A8A"),
        spaceAfter=12,
    )
    cover_title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=30,
        alignment=1,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=14,
    )
    cover_sub_style = ParagraphStyle(
        "CoverSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=11,
        leading=16,
        alignment=1,
        textColor=colors.HexColor("#475569"),
        spaceAfter=30,
    )
    cover_meta_style = ParagraphStyle(
        "CoverMeta",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=16,
        alignment=1,
        textColor=colors.HexColor("#1E293B"),
    )

    h1_style = ParagraphStyle(
        "AcademicH1",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True,
    )
    h2_style = ParagraphStyle(
        "AcademicH2",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=15,
        textColor=colors.HexColor("#1E40AF"),
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True,
    )
    body_style = ParagraphStyle(
        "AcademicBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14.5,
        textColor=colors.HexColor("#1E293B"),
        spaceAfter=6,
    )
    bullet_style = ParagraphStyle(
        "AcademicBullet",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14,
        leftIndent=16,
        firstLineIndent=-10,
        textColor=colors.HexColor("#334155"),
        spaceAfter=4,
    )

    det = blueprint.get("project_details", {})
    name = det.get("name", "Capstone Project")
    domain = det.get("domain", "Computer Engineering")
    duration = det.get("duration_months", 3)
    user_email = blueprint.get("user_email", "Candidate")

    story = []
    story.append(Spacer(1, 40))
    story.append(Paragraph("PROJECT ARCHITECTURE & BLUEPRINT SPECIFICATION", cover_inst_style))
    story.append(
        HRFlowable(
            width="60%",
            thickness=1.5,
            color=colors.HexColor("#2563EB"),
            spaceAfter=24,
            spaceBefore=6,
        )
    )
    story.append(Paragraph(name.upper(), cover_title_style))
    story.append(
        Paragraph(
            f"Domain: <b>{domain}</b> &nbsp;|&nbsp; Target Timeline: <b>{duration} Months</b>",
            cover_sub_style,
        )
    )
    story.append(Spacer(1, 80))

    meta_text = f"""
    <b>Candidate / Submitter:</b> {user_email}<br/>
    <b>Approval Status:</b> {blueprint.get('approval_status', 'Pending Final Review')}<br/>
    <b>Project Verification:</b> Multi-Agent Architectural Committee
    """
    story.append(Paragraph(meta_text, cover_meta_style))
    story.append(Spacer(1, 130))
    story.append(
        Paragraph(
            "Comprehensive Project Blueprint Generated via AI Academic Committee",
            ParagraphStyle(
                "CoverFooter",
                fontName="Helvetica-Oblique",
                fontSize=9,
                alignment=1,
                textColor=colors.HexColor("#64748B"),
            ),
        )
    )
    story.append(PageBreak())

    sections = [
        ("SECTION 1: IDEA FEASIBILITY & EVALUATION", blueprint.get("idea_evaluation", "")),
        ("SECTION 2: FUNCTIONAL SCOPE & BOUNDARIES", blueprint.get("scope_definition", "")),
        ("SECTION 3: ARCHITECTURAL TECHNOLOGY STACK", blueprint.get("technology_stack", "")),
        (
            "SECTION 4: SPRINT PLANNING & MILESTONE ROADMAP",
            blueprint.get("time_planning", "") or blueprint.get("timeline_milestones", ""),
        ),
        ("SECTION 5: RISK ASSESSMENT & MITIGATION", blueprint.get("risk_assessment", "")),
        (
            "SECTION 6: 14-SECTION UNIVERSITY THESIS FORMAT OUTLINE",
            blueprint.get("thesis_format", "") or blueprint.get("documentation_plan", ""),
        ),
    ]

    for section_title, content in sections:
        story.append(Paragraph(section_title, h1_style))
        story.append(
            HRFlowable(
                width="100%",
                thickness=0.8,
                color=colors.HexColor("#94A3B8"),
                spaceAfter=10,
                spaceBefore=2,
            )
        )

        lines = str(content).split("\n")
        for line in lines:
            trimmed = line.strip()
            if not trimmed:
                story.append(Spacer(1, 4))
                continue

            sanitized = re.sub(
                r"[\u2010\u2011\u2012\u2013\u2014\u2015\uFE58\uFE63\uFF0D]", "-", trimmed
            )
            sanitized = re.sub(r"[\u00A0\u2000-\u200B\u202F\u205F\u3000]", " ", sanitized)
            sanitized = (
                sanitized.replace("“", '"')
                .replace("”", '"')
                .replace("‘", "'")
                .replace("’", "'")
            )

            is_bullet = (
                sanitized.startswith("* ")
                or sanitized.startswith("- ")
                or sanitized.startswith("• ")
            )
            clean_line = re.sub(r"^[*\-•]\s+", "", sanitized)

            if "**" in clean_line:
                if clean_line.count("**") % 2 != 0:
                    parts = clean_line.split("**", 1)
                    clean_line = f"<b>{parts[0]}</b>{parts[1]}"
                else:
                    clean_line = re.sub(r"\*\*(.*?)\*\*", r"<b>\1</b>", clean_line)

            clean_line = clean_line.replace("**", "").replace("<", "&lt;").replace(">", "&gt;")
            clean_line = clean_line.replace("&lt;b&gt;", "<b>").replace("&lt;/b&gt;", "</b>")

            is_subheading = bool(
                re.match(r"^\d+\.\s+[A-Z]", clean_line)
                or re.match(r"^Month\s+\d+:", clean_line)
                or (
                    clean_line.startswith("<b>")
                    and clean_line.endswith("</b>")
                    and len(clean_line) < 90
                )
            )

            if is_subheading and len(clean_line) < 100:
                story.append(Spacer(1, 4))
                story.append(Paragraph(clean_line, h2_style))
            elif is_bullet:
                story.append(Paragraph(f"&bull;&nbsp;&nbsp;{clean_line}", bullet_style))
            else:
                story.append(Paragraph(clean_line, body_style))

        story.append(Spacer(1, 14))

    doc.build(story, canvasmaker=NumberedCanvas)
    buffer.seek(0)
    clean_filename = re.sub(r"[^a-zA-Z0-9_-]", "_", name)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={clean_filename}_Blueprint.pdf"},
    )


# EXPORT WORD
@app.get("/api/export/docx")
async def export_blueprint_docx(project_name: str):
    query = {
        "project_details.name": {"$regex": f"^{re.escape(project_name.strip())}$", "$options": "i"}
    }
    blueprint = database.blueprints_col.find_one(query, {"_id": 0})
    if not blueprint:
        raise HTTPException(status_code=404, detail=f"Blueprint for '{project_name}' not found.")

    doc = Document()
    det = blueprint.get("project_details", {})

    doc.add_heading(f"Project Blueprint: {det.get('name')}", 0)
    doc.add_paragraph(
        f"Domain: {det.get('domain')} | Duration: {det.get('duration_months')} Months\n"
    )

    sections = [
        ("SECTION 1: IDEA FEASIBILITY & EVALUATION", blueprint.get("idea_evaluation", "")),
        ("SECTION 2: FUNCTIONAL SCOPE & BOUNDARIES", blueprint.get("scope_definition", "")),
        ("SECTION 3: ARCHITECTURAL TECHNOLOGY STACK", blueprint.get("technology_stack", "")),
        (
            "SECTION 4: SPRINT PLANNING & MILESTONE ROADMAP",
            blueprint.get("time_planning", "") or blueprint.get("timeline_milestones", ""),
        ),
        ("SECTION 5: RISK ASSESSMENT & MITIGATION", blueprint.get("risk_assessment", "")),
        (
            "SECTION 6: 14-SECTION UNIVERSITY THESIS FORMAT OUTLINE",
            blueprint.get("thesis_format", "") or blueprint.get("documentation_plan", ""),
        ),
    ]

    for heading, text in sections:
        doc.add_heading(heading, level=1)
        for line in str(text).split("\n"):
            clean = (
                line.replace("**", "")
                .replace("###", "")
                .replace("##", "")
                .replace("#", "")
                .strip()
            )
            if clean:
                doc.add_paragraph(clean)

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    clean_filename = re.sub(r"[^a-zA-Z0-9_-]", "_", det.get("name", "project"))
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename={clean_filename}_Blueprint.docx"},
    )


def _build_thesis_pdf_buffer(
    name: str,
    domain: str,
    duration: int,
    user_email: str,
    approval_status: str,
    report_text: str,
) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=letter, leftMargin=54, rightMargin=54, topMargin=64, bottomMargin=64
    )
    styles = getSampleStyleSheet()

    cover_inst_style = ParagraphStyle(
        "CoverInst",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        alignment=1,
        textColor=colors.HexColor("#1E3A8A"),
        spaceAfter=12,
    )
    cover_title_style = ParagraphStyle(
        "CoverTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=24,
        leading=30,
        alignment=1,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=14,
    )
    cover_sub_style = ParagraphStyle(
        "CoverSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=11,
        leading=16,
        alignment=1,
        textColor=colors.HexColor("#475569"),
        spaceAfter=30,
    )
    cover_meta_style = ParagraphStyle(
        "CoverMeta",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=16,
        alignment=1,
        textColor=colors.HexColor("#1E293B"),
    )

    h1_style = ParagraphStyle(
        "AcademicH1",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=16,
        spaceAfter=8,
        keepWithNext=True,
    )
    body_style = ParagraphStyle(
        "AcademicBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14.5,
        textColor=colors.HexColor("#1E293B"),
        spaceAfter=6,
    )
    bullet_style = ParagraphStyle(
        "AcademicBullet",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=14,
        leftIndent=16,
        firstLineIndent=-10,
        textColor=colors.HexColor("#334155"),
        spaceAfter=4,
    )

    story = []
    story.append(Spacer(1, 40))
    story.append(Paragraph("14-SECTION UNIVERSITY THESIS REPORT", cover_inst_style))
    story.append(
        HRFlowable(
            width="60%",
            thickness=1.5,
            color=colors.HexColor("#2563EB"),
            spaceAfter=24,
            spaceBefore=6,
        )
    )
    story.append(Paragraph(name.upper(), cover_title_style))
    story.append(
        Paragraph(
            f"Domain: <b>{domain}</b> &nbsp;|&nbsp; Duration: <b>{duration} Months</b>",
            cover_sub_style,
        )
    )
    story.append(Spacer(1, 80))

    meta_text = f"""
    <b>Student Submitter:</b> {user_email}<br/>
    <b>Approval Status:</b> {approval_status}<br/>
    <b>Format Specification:</b> 14-Section University Academic Thesis Outline
    """
    story.append(Paragraph(meta_text, cover_meta_style))
    story.append(Spacer(1, 130))
    story.append(
        Paragraph(
            "A Technical Thesis Report Submitted in Partial Fulfillment of Academic Requirements",
            ParagraphStyle(
                "CoverFooter",
                fontName="Helvetica-Oblique",
                fontSize=9,
                alignment=1,
                textColor=colors.HexColor("#64748B"),
            ),
        )
    )
    story.append(PageBreak())

    lines = str(report_text).split("\n")
    for line in lines:
        trimmed = line.strip()
        if not trimmed:
            story.append(Spacer(1, 4))
            continue

        sanitized = re.sub(
            r"[\u2010\u2011\u2012\u2013\u2014\u2015\uFE58\uFE63\uFF0D]", "-", trimmed
        )
        sanitized = re.sub(r"[\u00A0\u2000-\u200B\u202F\u205F\u3000]", " ", sanitized)
        sanitized = (
            sanitized.replace("“", '"')
            .replace("”", '"')
            .replace("‘", "'")
            .replace("’", "'")
        )

        if re.match(r"^\*{0,2}\d{1,2}\.\s+.*?\*{0,2}:?$", sanitized):
            clean_heading = sanitized.replace("**", "").rstrip(":").strip()
            story.append(Spacer(1, 8))
            story.append(Paragraph(clean_heading, h1_style))
            story.append(
                HRFlowable(
                    width="100%",
                    thickness=0.8,
                    color=colors.HexColor("#CBD5E1"),
                    spaceAfter=8,
                    spaceBefore=2,
                )
            )
            continue

        is_bullet = (
            sanitized.startswith("* ")
            or sanitized.startswith("- ")
            or sanitized.startswith("• ")
        )
        clean_line = re.sub(r"^[*\-•]\s+", "", sanitized)

        if "**" in clean_line:
            if clean_line.count("**") % 2 != 0:
                parts = clean_line.split("**", 1)
                clean_line = f"<b>{parts[0]}</b>{parts[1]}"
            else:
                clean_line = re.sub(r"\*\*(.*?)\*\*", r"<b>\1</b>", clean_line)

        clean_line = clean_line.replace("**", "").replace("<", "&lt;").replace(">", "&gt;")
        clean_line = clean_line.replace("&lt;b&gt;", "<b>").replace("&lt;/b&gt;", "</b>")

        if is_bullet:
            story.append(Paragraph(f"&bull;&nbsp;&nbsp;{clean_line}", bullet_style))
        else:
            story.append(Paragraph(clean_line, body_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    buffer.seek(0)
    return buffer


def _fallback_14_section_text(blueprint: dict, name: str, domain: str, duration: int) -> str:
    det = blueprint.get("project_details", {}) if blueprint else {}
    problem = det.get("problem_statement") or "Not specified"
    idea_eval = (blueprint or {}).get("idea_evaluation") or ""
    scope_def = (blueprint or {}).get("scope_definition") or ""
    tech_stack = (blueprint or {}).get("technology_stack") or ""
    planning = (blueprint or {}).get("time_planning") or (blueprint or {}).get("timeline_milestones") or ""
    risk_eval = (blueprint or {}).get("risk_assessment") or ""
    thesis_outline = (blueprint or {}).get("thesis_format") or (blueprint or {}).get("documentation_plan") or ""

    return (
        f"1. Abstract\n{name} addresses {problem} within {domain} over a {duration}-month timeline.\n\n"
        f"2. Introduction\n{idea_eval or f'Overview and motivation for {name} in {domain}.'}\n\n"
        f"3. Problem Statement\n{problem}\n\n"
        f"4. Objectives\n{scope_def or f'Deliver a complete, testable implementation of {name}.'}\n\n"
        f"5. Literature Review\nReview of existing approaches and gaps motivating {name}.\n\n"
        f"6. Methodology\n{planning or f'Iterative development plan across {duration} months.'}\n\n"
        f"7. System Architecture\nLayered client, API, and data persistence design for {name}.\n\n"
        f"8. Technologies\n{tech_stack or 'Modern web/backend/AI stack tailored to the project.'}\n\n"
        f"9. Implementation\nCore modules, APIs, and UI workflows for {name}.\n\n"
        f"10. Testing & Validation\nFunctional, boundary, and integration test cases for {name}.\n\n"
        f"11. Results & Discussions\n{risk_eval or 'Evaluation outcomes, trade-offs, and performance notes.'}\n\n"
        f"12. Future Scope\nPlanned enhancements and scalability improvements.\n\n"
        f"13. Conclusion\nSummary of engineering outcomes and academic takeaways for {name}.\n\n"
        f"14. References\n{thesis_outline or '- Standard academic and framework documentation.'}"
    )


# FULL 14-SECTION MANUSCRIPT PDF & DOCX EXPORT
@app.get("/api/export/thesis-pdf")
def export_full_thesis_pdf(project_name: str):
    cleaned_name = (project_name or "").strip()
    blueprint = _safe_find_blueprint(cleaned_name, timeout_sec=2.0)

    det = blueprint.get("project_details", {}) if blueprint else {}
    name = det.get("name") or cleaned_name or "Capstone Project"
    domain = det.get("domain") or "Computer Engineering"
    duration = int(det.get("duration_months") or 3)
    user_email = blueprint.get("user_email", "Candidate") if blueprint else "Candidate"
    approval_status = (
        blueprint.get("approval_status", "Pending Final Review")
        if blueprint
        else "Pending Final Review"
    )

    report_text = (blueprint.get("full_thesis_report") or "").strip() if blueprint else ""
    if not report_text or any(
        k in report_text
        for k in ["model_decommissioned", "Technical Error", "Error code: 400", "decommissioned"]
    ):
        report_text = _fallback_14_section_text(blueprint or {}, name, domain, duration)

    buffer = _build_thesis_pdf_buffer(name, domain, duration, user_email, approval_status, report_text)
    clean_filename = re.sub(r"[^a-zA-Z0-9_-]", "_", name)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={clean_filename}_Full_Thesis.pdf"},
    )


@app.post("/api/export/thesis-pdf")
def export_full_thesis_pdf_post(req: ThesisPdfExportRequest):
    name = (req.project_name or "Capstone Project").strip()
    domain = (req.domain or "Computer Engineering").strip()
    duration = int(req.duration_months or 3)
    user_email = "Candidate"
    approval_status = "Pending Final Review"

    report_text = (req.manuscript_text or "").strip()
    blueprint = None

    if not report_text:
        blueprint = _safe_find_blueprint(name, timeout_sec=2.0)
        if blueprint:
            det = blueprint.get("project_details", {})
            name = det.get("name", name)
            domain = det.get("domain", domain)
            duration = det.get("duration_months", duration)
            user_email = blueprint.get("user_email", user_email)
            approval_status = blueprint.get("approval_status", approval_status)
            report_text = (blueprint.get("full_thesis_report") or "").strip()

    if not report_text:
        report_text = _fallback_14_section_text(blueprint or {}, name, domain, duration)

    buffer = _build_thesis_pdf_buffer(name, domain, duration, user_email, approval_status, report_text)
    clean_filename = re.sub(r"[^a-zA-Z0-9_-]", "_", name)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={clean_filename}_Full_Thesis.pdf"},
    )


@app.post("/api/export/thesis-docx")
def export_full_thesis_docx_post(req: ThesisPdfExportRequest):
    name = (req.project_name or "Capstone Project").strip()
    domain = (req.domain or "Computer Engineering").strip()
    duration = int(req.duration_months or 3)
    report_text = (req.manuscript_text or "").strip() or _fallback_14_section_text({}, name, domain, duration)

    doc = Document()
    doc.add_heading(f"14-Section Thesis Report: {name}", 0)
    doc.add_paragraph(f"Domain: {domain} | Duration: {duration} Months\n")

    for line in report_text.split("\n"):
        clean = line.replace("**", "").strip()
        if not clean:
            continue
        if re.match(r"^\d{1,2}\.\s+", clean):
            doc.add_heading(clean, level=1)
        else:
            doc.add_paragraph(clean)

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    clean_filename = re.sub(r"[^a-zA-Z0-9_-]", "_", name)
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename={clean_filename}_Full_Thesis.docx"},
    )