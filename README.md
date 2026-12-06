# 🎓 AI Project Mentor

### 🚀 From Project Idea to Final Viva Defense

<div align="center">

[![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com)
[![Python 3.10+](https://img.shields.io/badge/Python_3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Groq Cloud](https://img.shields.io/badge/Groq_GPT--OSS_&_Llama-F55036?style=for-the-badge&logo=groq&logoColor=white)](https://groq.com)


<p align="center">
  <b>A smart, all-in-one mentor for ANYONE who wants to build a project but doesn't know where to start.</b><br/>
  From first-time beginner ideas and semester mini-projects to hackathon MVPs and university final viva defenses — AI Project Mentor turns your raw thoughts into a structured architecture, tracks your progress, and guides you all the way to completion.
</p>

[🎯 Who Is This For?](#-who-is-this-for) •
[💡 Why This Platform?](#-why-ai-project-mentor) •
[🔄 How It Works](#-how-it-works-step-by-step) •
[🤖 The 6 AI Agents](#-the-6-ai-planning-agents) •
[✨ Student Features](#-student-platform-features) •
[👩‍🏫 Faculty Features](#-faculty-portal-features) •
[⚖️ Viva Rubric](#-standardized-50-mark-viva-defense-rubric) •
[🚀 Quick Start Guide](#-quick-start-guide)

</div>

---
## Live Link: https://ai-project-mentor-1.onrender.com/
## 🎯 Who Is This For?

**AI Project Mentor is NOT just for final-year college capstones.** It is built for **anyone with a project idea who needs guidance on where to start and how to finish**:

- 🐣 **Complete Beginners & Self-Learners**: Have a cool idea, but don't know whether to use Python, React, Node.js, or SQL? Type your idea in plain English, and the 6 AI agents will recommend the easiest tech stack and a step-by-step roadmap to build it.
- ⚡ **Hackathon Teams & Rapid Prototypers**: Need to design a solid MVP architecture under time pressure? Generate user personas, boundaries, and sprint milestones in seconds.
- 📚 **1st, 2nd & 3rd Year Mini-Projects**: Perfect for semester assignments and college lab projects that need organized tasks, Kanban tracking, and clean technical documentation.
- 🎓 **Final-Year Engineering Students**: Everything you need to ace your capstone — milestone tracking, revision resubmissions, an automated 14-section thesis generator ready for black-book binding, and an AI mock viva examiner.
- 👩‍🏫 **Professors, Guides & Mentors**: A complete evaluation suite to review submitted blueprints, monitor student progress, check 14-section reports, schedule viva slots, manage marksheets, and grade final defenses with automatic verdicts and customizable rubrics.

---

## 💡 Why AI Project Mentor?

Starting a new project is exciting, but most people get stuck before they even write their first line of code:

| ❌ Common Roadblocks (Where People Get Stuck) | ✅ With AI Project Mentor (How It Helps You) |
|---|---|
| **Don't Know Where to Start**: You have a vision, but no clue which tools, databases, or frameworks to pick. | 🤖 **AI Architecture Wizard**: Turns your raw idea into realistic goals, recommended tech stacks, and step-by-step phases. |
| **Losing Motivation & Getting Lost**: Big projects feel overwhelming without clear daily or weekly steps. | 📋 **Interactive Kanban Board**: Breaks the whole project into bite-sized milestones (*To Do*, *In Progress*, *Done*). |
| **No Clear Progress Tracking**: Without clear milestones, projects get delayed until the very last minute. | 📈 **Live Milestone Tracking**: Visual completion sliders, phase filters, and update timestamps keep everyone aligned. |
| **Fear of Viva & Technical Questions**: You built something, but don't know how to defend your choices to evaluators. | 💬 **AI Viva Preparation Chat**: A 24/7 mock examiner trained on your exact project stack to quiz you and build your confidence. |
| **Thesis & Report Formatting Pain**: Writing a 14-section report and auditing citations or sections takes days of manual effort. | 📄 **14-Section Thesis & Checker**: Compiles academic reports, runs AI compliance audits, supports single/multi-section remarks, and exports PDF/DOCX. |
| **Inconsistent or Subjective Grading**: College evaluations often lack clear digital rubrics, marksheets, and schedules. | ⚖️ **Interactive Rubric, Marksheet & Slots**: Project-first grading with custom dimensions, automatic verdicts, multi-format marksheet export, and slot scheduling. |

---

## 🔄 How It Works (Step-by-Step)

```mermaid
graph TD
    classDef student fill:#dbeafe,stroke:#2563eb,stroke-width:2px,color:#1e3a8a;
    classDef faculty fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d;
    classDef ai fill:#f3e8ff,stroke:#9333ea,stroke-width:2px,color:#581c87;
    classDef doc fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#78350f;

    subgraph Step1["1. Project Inception & Approval"]
        A["💡 Student enters project idea & skill level"]:::student --> B["🤖 6 AI Agents create complete Blueprint"]:::ai
        B --> C["👩‍🏫 Faculty reviews blueprint (Approved / Needs Revision / Rejected)"]:::faculty
        C --> C2["🔄 Student addresses feedback & resubmits revision"]:::student
    end

    subgraph Step2["2. Building, Tracking & Scheduling"]
        C2 --> D["📋 Student manages tasks on Kanban Board & tracks progress"]:::student
        D --> E["📅 Faculty schedules review rounds, dates & slots"]:::faculty
        D --> F["💬 Student prepares with AI Viva Chatbot"]:::ai
    end

    subgraph Step3["3. Thesis Audit & Final Viva"]
        F --> G["📑 14-Section Thesis Checker, AI audit & PDF/Word export"]:::doc
        G --> H["⚖️ Faculty grades defense with interactive Rubric & auto verdict"]:::faculty
        H --> I["🏆 Marks recorded in Viva Marks Sheet (Excel / PDF / Word)"]:::faculty
    end
```

---

## 🤖 The 6 AI Planning Agents

When you submit an idea, the platform launches a council of 6 specialized AI agents backed by Groq models (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`, with fallback support) and Gemini-powered mentoring:

```mermaid
flowchart LR
    classDef input fill:#f1f5f9,stroke:#64748b,stroke-width:2px,color:#0f172a;
    classDef agent fill:#eff6ff,stroke:#3b82f6,stroke-width:2px,color:#1e3a8a;
    classDef out fill:#f0fdf4,stroke:#22c55e,stroke-width:2px,color:#14532d;

    In["💡 Your Raw Project Idea"]:::input --> Engine["🧠 Groq Multi-Agent Engine"]:::agent

    Engine --> A1["💡 1. Idea Evaluation<br/>Novelty, feasibility & concept check"]:::agent
    Engine --> A2["🎯 2. Project Scope<br/>Goals, deliverables & boundaries"]:::agent
    Engine --> A3["⚙️ 3. Tech Stack<br/>Frontend, backend, DB & tradeoffs"]:::agent
    Engine --> A4["📅 4. Time Planning<br/>Semester roadmap & weekly milestones"]:::agent
    Engine --> A5["🛡️ 5. Risk Assessment<br/>Vulnerabilities & examiner traps"]:::agent
    Engine --> A6["📄 6. Thesis Format<br/>14-section academic documentation"]:::agent

    A1 & A2 & A3 & A4 & A5 & A6 --> Out["📋 Complete Project Blueprint"]:::out
```

- **💡 Idea Evaluation Agent**: Validates your initial concept, analyzes originality, checks practical feasibility, and helps refine vague thoughts into an achievable engineering project.
- **🎯 Project Scope Agent**: Clearly explains the problem formulation, primary objectives, key features, target user personas, and explicit boundaries (what is in-scope vs. out-of-scope).
- **⚙️ Tech Stack Agent**: Recommends the optimal frontend, backend, database, and libraries based on your skill level, explaining why each tool is chosen and the architectural tradeoffs.
- **📅 Time Planning Agent**: Creates a realistic multi-month development roadmap with tasks, expected deliverables, and verification checks.
- **🛡️ Risk Assessment Agent**: Identifies technical vulnerabilities, potential bottlenecks, and execution risks while providing actionable mitigation protocols.
- **📄 Thesis Format Agent**: Structures the project into a 14-section academic outline and full manuscript ready for documentation and submission.

---

## ✨ Student Platform Features

Everything a student needs to take a project from concept to final submission:

- **🤖 AI Architecture Wizard**: Fill in your title, domain, and a short idea. Get back a full architecture blueprint in seconds.
- **🔄 Revision Resubmission Flow**: When a project is marked *Needs Revision*, review faculty feedback and resubmit your updated blueprint back into the review queue.
- **📋 Interactive Kanban Board**: Move milestone cards between *To Do*, *In Progress*, and *Done* to keep your team organized.
- **💬 AI Viva Preparation Chat**: A 24/7 AI mentor that knows your project's context and tech stack to help with debugging, architecture, and viva prep.
- **📈 Live Progress Slider**: Update your completion percentage, current phase, and progress notes anytime.
- **📚 References, Team Split & Readiness Checklist**: Manage IEEE citations, track team contribution splits, and verify submission readiness.
- **📄 14-Section Thesis & Export**: Compile and edit your 14-section thesis report and export in PDF or Word (`.docx`).
- **🔐 Persistent Session & Theme**: Stays signed in across page refreshes and remembers your light/dark theme preference until you explicitly sign out.

---

## 👩‍🏫 Faculty Portal Features

A complete control center for project guides, department heads, and external examiners:

- **🏛️ Evaluation Portal**: Read submitted blueprints, generate AI executive summaries, and record formal verdicts (*Approved*, *Needs Revision*, or *Rejected*).
- **📈 Student Progress Tracker**: Monitor cohort sprint completion percentages, current phases, update timestamps, expandable progress notes, and phase filters.
- **⚖️ Interactive Viva & Defense Rubric**:
  - Starts with project selection—plus an **Add Project** option if a project isn't listed yet.
  - Supports adding or removing custom assessment dimensions dynamically.
  - Automatically calculates the **Committee Verdict** (*Excellent*, *Satisfactory*, *Re-examination*) based on points earned.
- **📝 Final Report & Thesis Checker**:
  - View the 14-section manuscript alongside a contained **AI Report & Citation Audit** panel (without full-page scroll hijacking).
  - Post revision remarks for one section, multiple selected sections (such as *1. Abstract* and *14. References*), or all 14 sections at once—with a post-submission confirmation view and **View Another** flow.
- **📊 Viva Marks Sheet**: View all graded projects in one ledger, filter by verdict, and export in Excel (`.xls`), PDF (`.pdf`), or Word (`.rtf`).
- **📅 Viva Schedule & Slots**: Assign review rounds (*Review 1*, *Review 2*, *Final Viva*), dates, time slots, and rooms/meeting links, optionally publish to the Noticeboard, and book another project slot smoothly.
- **📢 Department Noticeboard**: Post announcements about deadlines, formatting guidelines, or viva schedules that alert students immediately.

---

## ⚖️ Standardized 50-Mark Viva Defense Rubric

The platform provides a structured digital scorecard (with automatic committee verdict calculation and support for custom dimensions):

| Category | Max Marks | What the Examiners Check |
|---|---:|---|
| **1. System Architecture & Modularity** | 10 | Separation of concerns, clean interfaces, and scalability. |
| **2. Code Implementation & Execution** | 20 | Working prototype, error handling, security, and code cleanliness. |
| **3. Presentation & Slide Clarity** | 10 | Problem articulation, visual diagrams, and time management. |
| **4. Viva Defense & Technical Q&A** | 10 | Design trade-offs, debugging rationale, and depth of understanding. |
| **Total Marks** | **50** | **Auto Verdict**: `Excellent` (≥ 80%) • `Satisfactory` (50–79%) • `Re-examination` (< 50%) |

---

## 📑 14-Section University Thesis Structure

The built-in thesis module and checker cover all 14 standard sections:

```text
├── 1. Abstract
├── 2. Introduction
├── 3. Problem Statement
├── 4. Objectives
├── 5. Literature Review
├── 6. Methodology
├── 7. System Architecture
├── 8. Technologies
├── 9. Implementation
├── 10. Testing & Validation
├── 11. Results & Discussions
├── 12. Future Scope
├── 13. Conclusion
└── 14. References
```

---

## 🛠️ Tech Stack & Tools Used

| Layer | Technology | Why We Use It |
|---|---|---|
| **💻 Frontend** | React 18 + Vite | Fast user interface with instant navigation and light/dark mode. |
| **🎨 Styling** | Tailwind CSS | Clean, responsive portal styling across student and faculty views. |
| **🔣 Icons** | Lucide React | Crisp SVG icons across sidebars, cards, and action controls. |
| **⚡ Backend** | FastAPI (Python 3.10+) | Asynchronous REST API with interactive Swagger docs. |
| **🗄️ Database** | MongoDB Atlas | Stores users, blueprints, revisions, progress updates, thesis comments, viva scores, and notices. |
| **🧠 AI Engine** | Groq Cloud & Google Gemini | Low-latency LLM inference for blueprints, summaries, mentor chat, and report audits. |
| **📑 PDF Export** | ReportLab | Generates formatted PDF blueprints and 14-section thesis reports. |
| **📝 Word Export** | `python-docx` & RTF | Produces editable `.docx` thesis documents and `.rtf` marksheets. |

---

## 📂 Project Structure

```text
AI-Project-Mentor/
├── backend/
│   ├── main.py                              # FastAPI endpoints, multi-agent logic, exports & grading
│   ├── database.py                          # MongoDB Atlas connection & database queries
│   ├── models.py                            # Pydantic models & data validation
│   ├── agents/
│   │   ├── council_agents.py                # 6-agent council & interactive mentor prompts
│   │   ├── llm_client.py                    # Gemini LLM client with model fallback
│   │   └── anthropic_agents.py              # Optional Anthropic agent module
│   └── requirements.txt                     # Python backend dependencies
│
├── frontend-react/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CustomSelect.jsx             # Reusable styled dropdown component
│   │   │   └── Sidebar.jsx                  # Role-aware navigation menu (Student & Faculty)
│   │   ├── context/
│   │   │   └── ThemeContext.jsx             # Persistent light/dark theme provider
│   │   ├── utils/
│   │   │   └── noticeStorage.js             # Local noticeboard & announcement helpers
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx              # Public portal landing page & role guides
│   │   │   ├── AuthPage.jsx                 # Sign in & registration with role guard
│   │   │   ├── DashboardPage.jsx            # Student project hub & progress stats
│   │   │   ├── FacultyDashboardPage.jsx     # Faculty overview & quick actions
│   │   │   ├── FacultyReviewPage.jsx        # Blueprint evaluation & verdicts
│   │   │   ├── WorkspacePage.jsx            # 6-Agent blueprint generation wizard
│   │   │   ├── ProjectHistoryPage.jsx       # Saved student project history
│   │   │   ├── BenchmarksPage.jsx           # Explore past projects
│   │   │   ├── VivaGradingPage.jsx          # Project-first viva rubric, custom dimensions & auto verdict
│   │   │   ├── FacultyThesisCheckerPage.jsx # 14-section report viewer, AI audit & multi-section remarks
│   │   │   ├── VivaMarksSheetPage.jsx       # Graded viva ledger with Excel / PDF / Word export
│   │   │   ├── VivaSchedulePage.jsx         # Viva round, date, time & venue slot scheduler
│   │   │   ├── NoticeboardPage.jsx          # Institutional cohort announcements
│   │   │   ├── StudentProgressUpdatePage.jsx# Student progress & completion sliders
│   │   │   ├── BatchProgressTrackerPage.jsx # Faculty cohort progress tracker
│   │   │   ├── SettingsPage.jsx             # Profile, preferences & theme settings
│   │   │   ├── ChatMentorPage.jsx           # AI mentor chat
│   │   │   ├── KanbanPage.jsx               # Sprint roadmap milestone board
│   │   │   ├── ThesisDocPage.jsx            # 14-section thesis compiler & export
│   │   │   ├── ReferencesPage.jsx           # Literature & IEEE citations manager
│   │   │   ├── TeamPage.jsx                 # Team roles & contribution splits
│   │   │   └── ReadinessChecklistPage.jsx   # Final submission readiness checklist
│   │   ├── App.jsx                          # Persistent session, routing & screen layout
│   │   ├── index.css                        # Custom styling tokens
│   │   └── main.jsx                         # React application entry point
│   ├── vite.config.js                       # Development server config (port 5174)
│   └── package.json                         # Node.js dependencies
│
├── AI_Project_Mentor.ipynb                  # Exploratory notebook
├── requirements.txt                         # Root Python backend dependencies
├── .env                                     # Environment variables (API keys & DB URI, gitignored)
├── .gitignore                               # Git ignore rules
├── LICENSE                                  # MIT Open-Source License
└── README.md                                # Project documentation
```

---

## 🔌 API Endpoints Reference

All backend routes are documented with interactive Swagger docs at `http://127.0.0.1:8000/docs`:

| Method | Route | Who Uses It | What It Does |
|---|---|---|---|
| `POST` | `/api/auth/register` | Anyone | Create a new student or faculty account. |
| `POST` | `/api/auth/login` | Anyone | Sign in and receive an active user session. |
| `POST` | `/api/generate-blueprint` | Student | Run the 6-agent AI council to create a project blueprint. |
| `POST` | `/api/student/resubmit` | Student | Resubmit a revised blueprint back into *Pending Review*. |
| `GET` | `/api/user/history` | Student | Get all saved projects belonging to the logged-in student. |
| `DELETE` | `/api/project/{project_name}` | Student | Delete a saved project by name. |
| `POST` | `/api/student/update-progress` | Student | Update completion percentage, current phase, and progress notes. |
| `PUT` | `/api/project/team` | Student | Save team members and contribution splits. |
| `POST` | `/api/project/team/notify` | Student | Send team invitation notifications. |
| `POST` | `/api/mentor/chat` | Student | Chat with the context-aware AI project mentor. |
| `POST` | `/api/ai/enhance-idea` | Student | Enhance and structure a raw project idea. |
| `POST` | `/api/ai/viva-prep` | Student | Generate AI viva preparation questions and answers. |
| `GET` | `/api/faculty/blueprints` | Faculty | View all project submissions across the department. |
| `POST` | `/api/faculty/review` | Faculty | Submit supervisor review comments and approval verdicts. |
| `POST` | `/api/faculty/summarize` | Faculty | Generate a 4-point AI executive summary for a blueprint. |
| `GET` | `/api/project/full-thesis` | Both | Fetch or compile the 14-section thesis manuscript. |
| `PUT` | `/api/project/full-thesis` | Student | Save edits to the 14-section thesis manuscript. |
| `POST` | `/api/faculty/verify-report` | Faculty | Run an AI structural, originality, and citation audit on a report. |
| `POST` | `/api/faculty/thesis-comment` | Faculty | Save section-specific or full-report revision remarks. |
| `POST` | `/api/faculty/viva-grading` | Faculty | Save viva scores and committee verdict. |
| `GET` | `/api/faculty/viva-scores` | Faculty | Fetch all recorded viva scores for the marksheet. |
| `POST` | `/api/faculty/announcements` | Faculty | Broadcast a notice to all students. |
| `GET` | `/api/announcements` | Both | Fetch active announcements for the noticeboard. |
| `GET` | `/api/export/pdf` | Student | Download project blueprint as a formatted PDF. |
| `GET` | `/api/export/docx` | Student | Download editable project blueprint in Word (`.docx`) format. |
| `GET` / `POST` | `/api/export/thesis-pdf` | Both | Export the 14-section thesis report as PDF. |
| `POST` | `/api/export/thesis-docx` | Both | Export the 14-section thesis report as Word (`.docx`). |

---

## 🚀 Quick Start Guide

Follow these steps to run the complete platform on your computer.

### 1. Prerequisites

Make sure you have installed:

- **Node.js** (version 18 or higher) — [Download](https://nodejs.org/)
- **Python** (version 3.10 or higher) — [Download](https://www.python.org/downloads/)
- **MongoDB** (Local instance or free [MongoDB Atlas](https://www.mongodb.com/atlas) cloud URI)
- **Groq API Key** — [console.groq.com](https://console.groq.com)
- **Gemini API Key** — [aistudio.google.com](https://aistudio.google.com)

### 2. Backend Setup (FastAPI)

From the project root directory (`AI-Project-Mentor/`), create and activate a Python virtual environment:

```bash
# On Windows (PowerShell / CMD):
python -m venv venv
venv\Scripts\activate

# On macOS or Linux:
python3 -m venv venv
source venv/bin/activate
```

Install the Python dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the project root:

```env
GROQ_API_KEY=gsk_your_groq_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
MONGODB_URI=mongodb://localhost:27017
DATABASE_NAME=ai_project_mentor_db
```

Start the backend server from the project root:

```bash
uvicorn backend.main:app --reload --port 8000
```

- **Backend API**: `http://127.0.0.1:8000`
- **Interactive API Docs (Swagger)**: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup (React + Vite)

Open a second terminal and enter the `frontend-react/` directory:

```bash
cd frontend-react
```

Install the frontend packages:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

Open your browser at: `http://localhost:5174`

---

## 👥 User Roles & How to Use

### 👨‍🎓 For Students

1. Open `http://localhost:5174` and choose **Student Sign In** (or register a new account).
2. Go to **Create New Project** to generate a blueprint using the 6 AI agents, or use **Resubmit Revision** if your project needs changes after faculty evaluation.
3. Track tasks on **Roadmap & Tasks**, update completion on **My Progress Update**, manage **References** and **Team Split**, and verify with **Readiness Checklist**.
4. Use **AI Mentor Chat** for guidance and export your 14-section report from **Thesis & Export**.

### 👩‍🏫 For Faculty & Guides

1. Open `http://localhost:5174` and choose **Faculty Sign In**.
2. Use **Evaluation Portal** to review blueprints, **Student Progress Tracker** to monitor cohort progress, and **Thesis Checker** to audit 14-section manuscripts and post section remarks.
3. Schedule review and viva slots in **Viva Schedule & Slots**, grade defenses in **Viva & Defense Rubric**, and view/export results in **Viva Marks Sheet**.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
