import asyncio
import json
import re
from backend.agents.llm_client import call_llm, call_llm_async


def _parse_json_safely(raw_text: str, fallback: dict) -> dict:
    """Strips markdown fences and safely parses JSON even if extra text surrounds it."""
    if not raw_text:
        return fallback

    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_text.strip(), flags=re.MULTILINE).strip()

    try:
        return json.loads(cleaned)
    except Exception:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except Exception:
                pass
    return fallback


def student_profiler_agent(raw_idea: str, user_level: str) -> dict:
    """Generates non-redundant clarifying questions without repeating the duration slider."""
    prompt = f"""You are an Expert AI Student Profiler.
The student has selected level: "{user_level}".
Project Idea: "{raw_idea}"

Task:
1. Generate exactly 3 targeted clarifying questions based on skill level:
  - If Beginner: Ask 3 simple, non-technical questions (Core goal/purpose, Who will use it, Expected final screen/output). Do NOT ask about duration or deadlines.
  - If Intermediate: Ask 3 practical questions (Key MVP features, External APIs or datasets needed, User workflow). Do NOT ask about duration.
  - If Advanced: Ask 3 technical architecture questions (Model pipeline/latency, Data ingestion/caching, Scalability & deployment constraints). Do NOT ask about duration.
2. Suggest a short, innovative Academic Project Name (2-4 words) and Domain.

Return strictly valid JSON with this schema (no markdown fences):
{{
  "level": "{user_level}",
  "suggested_name": "Short Project Name",
  "suggested_domain": "Domain Name",
  "questions": [
    "Question 1",
    "Question 2",
    "Question 3"
  ]
}}"""

    fallback = {
        "level": user_level,
        "suggested_name": f"{raw_idea[:25].strip() or 'Capstone'} Hub",
        "suggested_domain": "Applied Software Engineering",
        "questions": [
            "What is the main problem your users face right now, and how should this system solve it?",
            "Who are the primary users or roles interacting with the platform?",
            "What key output, dashboard, or report should users get at the end?"
        ],
    }

    raw_res = call_llm(
        prompt,
        system_prompt="You are a strict JSON generator. Return only valid JSON with every string completed.",
        max_tokens=1200,
    )
    return _parse_json_safely(raw_res, fallback)


def _build_council_prompt_and_fallback(project, level: str = "Beginner"):
    level_instruction = {
        "Beginner": "Use simple, clear, everyday engineering explanations. Avoid unnecessary jargon and explain concepts clearly.",
        "Intermediate": "Use standard software engineering terms. Focus on practical APIs, database schema design, modular structure, and testing.",
        "Advanced": "Provide strong technical depth. Cover architecture trade-offs, data/model pipelines, reliability, and deployment."
    }.get(level, "Use clear and practical language.")

    prompt = f"""You are the Master AI Academic Project Council.
Audience Level: {level.upper()}
Tone & Vocabulary Rule: {level_instruction}

Project Details:
- Name: {project.name}
- Domain: {project.domain}
- Duration: {project.duration_months} Months
- Student Preference / Stack: {project.preferred_tech}
- Problem Statement & Answers: {project.problem_statement}

Write clean, well-structured, line-spaced academic responses.
CRITICAL RULES:
- Do NOT cut off any sentence, bullet point, milestone, or reference mid-way.
- Keep each section concise yet complete (3-4 crisp bullets or clear paragraphs per subsection) so all 8 keys finish cleanly inside one response.
- Escape any double quotes inside JSON strings properly (`\\"`) and use `\\n` for line breaks.

Return strictly valid JSON with this exact schema:
{{
  "idea_evaluation": "1. Academic Feasibility:\\n...\\n\\n2. Core Problem Solved:\\n...\\n\\n3. Target Audience & Users:\\n...\\n\\n4. Key Innovation Factors:\\n- ...",
  "scope_definition": "1. Project Objective:\\n...\\n\\n2. Top 5 MVP Features:\\n- Feature 1: ...\\n- Feature 2: ...\\n- Feature 3: ...\\n- Feature 4: ...\\n- Feature 5: ...\\n\\n3. Scope Boundaries:\\n...\\n\\n4. Non-Goals (Out of Scope):\\n- ...\\n\\n5. Expected Deliverables:\\n...",
  "technology_stack": "- Programming Language: ... - Why: ...\\n- AI/ML or Core Libraries: ... - Why: ...\\n- Database: ... - Why: ...\\n- Backend Framework: ... - Why: ...\\n- Frontend Framework: ... - Why: ...\\n- Deployment Platform: ... - Why: ...",
  "architecture_diagram": "graph TD\\n    A[Client UI] --> B[Backend API]\\n    B --> C[Processing / AI Service]\\n    B --> D[(Database)]",
  "timeline_milestones": "{project.duration_months}-Month Milestone Roadmap:\\n- Month 1: ... (Task, Deliverable, Verification)\\n- Month 2: ...\\n- Final Month: Integration, testing, and documentation.",
  "risk_assessment": "1. Technical Risks:\\n- Risk 1: ...\\n- Risk 2: ...\\n\\n2. Timeline & Scope Risks:\\n- Risk 3: ...\\n\\n3. Mitigations:\\n- Mitigation 1: ...\\n- Mitigation 2: ...",
  "documentation_plan": "14-Section University Thesis Outline:\\n1. Abstract: ...\\n2. Introduction: ...\\n3. Problem Statement: ...\\n4. Objectives: ...\\n5. Literature Review: ...\\n6. Methodology: ...\\n7. System Architecture: ...\\n8. Technologies: ...\\n9. Implementation: ...\\n10. Testing & Validation: ...\\n11. Results & Discussions: ...\\n12. Future Scope: ...\\n13. Conclusion: ...\\n14. References:\\n- Complete reference 1\\n- Complete reference 2",
  "implementation_guide": "Phase 1: Setup & Dependencies\\n- Install packages and configure environment variables.\\n\\nPhase 2: Core Modules & APIs\\n- Build backend endpoints, database models, and UI views.\\n\\nPhase 3: Testing & Deployment\\n- Verify workflows, fix edge cases, and deploy."
}}"""

    fallback = {
        "idea_evaluation": f"1. Academic Feasibility:\n{project.name} is well-suited for a {project.duration_months}-month academic capstone in {project.domain}.\n\n2. Core Problem Solved:\nAddresses {project.problem_statement} with a structured workflow.",
        "scope_definition": "1. Project Objective:\nDeliver a working, testable prototype with clear documentation.\n\n2. Top 5 MVP Features:\n- Core workflow & input handling\n- Structured data storage\n- Status & progress tracking\n- Mentor review / feedback flow\n- Report export",
        "technology_stack": "- Frontend: React / Tailwind CSS\n- Backend: FastAPI / Python\n- Database: MongoDB / PostgreSQL\n- Deployment: Cloud / Render / Vercel",
        "architecture_diagram": "graph TD\n    A[Client UI] --> B[API Server]\n    B --> C[(Database)]",
        "timeline_milestones": f"{project.duration_months}-Month Milestone Roadmap:\n- Phase 1: Setup, requirements, and core architecture.\n- Phase 2: Core features, APIs, and database integration.\n- Phase 3: Testing, refinement, report export, and viva prep.",
        "risk_assessment": "1. Technical Risks:\n- API latency or rate limits.\n\n2. Mitigations:\n- Add caching, error handling, and fallback logic.",
        "documentation_plan": "14-Section University Thesis Outline:\n1. Abstract\n2. Introduction\n3. Problem Statement\n4. Objectives\n5. Literature Review\n6. Methodology\n7. System Architecture\n8. Technologies\n9. Implementation\n10. Testing & Validation\n11. Results & Discussions\n12. Future Scope\n13. Conclusion\n14. References",
        "implementation_guide": "Phase 1: Environment Setup\n- Initialize project repository and dependencies.\n\nPhase 2: Core Implementation\n- Build key modules and test endpoints.\n\nPhase 3: Verification\n- Run end-to-end tests and prepare thesis report.",
    }

    return prompt, fallback


def master_council_agent(project, level: str = "Beginner") -> dict:
    """Executes the AI Council synchronously."""
    prompt, fallback = _build_council_prompt_and_fallback(project, level=level)
    raw_res = call_llm(
        prompt,
        system_prompt="You are a strict JSON generator. Return only valid JSON with complete strings and no unescaped control characters.",
        max_tokens=8192,
    )
    return _parse_json_safely(raw_res, fallback)


async def master_council_agent_async(project, level: str = "Beginner") -> dict:
    """Non-blocking async version for FastAPI routes."""
    prompt, fallback = _build_council_prompt_and_fallback(project, level=level)
    try:
        raw_res = await call_llm_async(
            prompt,
            system_prompt="You are a strict JSON generator. Return only valid JSON with complete strings and no unescaped control characters.",
            max_tokens=8192,
            per_model_timeout=25.0,
        )
        return _parse_json_safely(raw_res, fallback)
    except Exception:
        return fallback


def generate_project_takeaways(project: dict) -> list[str]:
    """Generates 3-4 project-specific, plain-language bullet points for the scorecard modal."""
    details = project.get("project_details") or {}
    name = project.get("name") or details.get("name") or "Project"
    domain = project.get("domain") or details.get("domain") or "Software Engineering"
    problem = (
        project.get("problem_statement")
        or details.get("problem_statement")
        or project.get("summary")
        or ""
    )
    remarks = project.get("faculty_remarks") or project.get("remarks") or ""
    status = project.get("approval_status") or project.get("status") or "Pending Review"
    score = project.get("viva_score") or project.get("total_marks") or ""

    prompt = f"""Write 3 to 4 short, original bullet points for "Key Takeaways & Common Pitfalls" based ONLY on this project's actual details and review status.

Project Name: {name}
Domain: {domain}
Problem & Details: {problem}
Review Status: {status}
Faculty Remarks: {remarks or 'None yet'}
Score: {score or 'Not graded yet'}

Rules:
- Return strictly JSON: {{"bullets": ["point 1", "point 2", "point 3"]}}
- Write in simple, easy-to-understand everyday English (no long academic paragraphs or jargon).
- Each bullet must be 1 short, specific sentence tied directly to "{name}" and "{domain}"—never generic boilerplate.
- If faculty remarks exist, directly reflect what needs improvement or what went well."""

    fallback_bullets = [
        f"Keep {name} focused on solving its main {domain} use case reliably before adding extras.",
        f"Test {name} with realistic user inputs and edge cases so demos run without errors."
    ]
    if remarks.strip():
        fallback_bullets.append(f"Faculty feedback to address: {remarks.strip()}")
    else:
        fallback_bullets.append(
            f"Prepare clear examples showing how {name} improves on existing {domain} tools."
        )

    raw_res = call_llm(
        prompt,
        system_prompt="Return strictly valid JSON with a 'bullets' array of 3 to 4 short, plain-language strings.",
        max_tokens=500,
    )
    parsed = _parse_json_safely(raw_res, {"bullets": fallback_bullets})
    bullets = parsed.get("bullets")
    if isinstance(bullets, list) and len(bullets) > 0:
        return [str(b).strip().lstrip("-•* ") for b in bullets if str(b).strip()][:4]
    return fallback_bullets


def progress_tracking_agent(project_name: str, week: int, completed: str, blockers: str) -> str:
    prompt = f"""Analyze this student's weekly project status:
Project: {project_name} | Week: {week}
Completed Tasks: {completed}
Blockers Encountered: {blockers}

Provide:
1. Health Status: [ON TRACK] or [AT RISK]
2. Step-by-Step Action Plan to resolve blockers
3. Recommended Sprints for Next Week"""
    return call_llm(prompt, system_prompt="You are an encouraging Academic Project Mentor.", max_tokens=1800)


async def interactive_mentor_agent_async(
    project_name: str, context: str, query: str, mode: str = "general"
) -> str:
    mode_instructions = {
        "viva": "You are a Rigorous University Viva Defense Examiner. Ask sharp, project-specific technical questions, test architectural trade-offs, and explain how to defend weak spots.",
        "architecture": "You are a Principal Software Architect. Provide concrete API design, schema structure, trade-offs, and performance/scalability improvements for the project.",
        "thesis": "You are an Academic Thesis & Research Advisor. Help with IEEE/ACM references, literature gaps, methodology framing, and evaluation metrics.",
        "debugger": "You are a Senior Engineering Debugger. Give clear step-by-step debugging steps, edge cases, and practical fixes.",
        "general": "You are the Lead Academic Project Mentor. Give clear, structured, practical engineering guidance.",
    }
    role_instruction = mode_instructions.get((mode or "general").lower(), mode_instructions["general"])

    system_prompt = (
        f"{role_instruction} "
        "Provide clear, structured, complete guidance without markdown hashtags (# or ##). "
        "Finish every sentence and bullet point cleanly."
    )

    prompt = f"""Project Name: {project_name}
Context:
{(context or '')[:1500]}

Question:
{query}"""

    return await asyncio.wait_for(
        call_llm_async(
            prompt,
            system_prompt=system_prompt,
            max_tokens=1600,
            per_model_timeout=12.0,
        ),
        timeout=22.0,
    )