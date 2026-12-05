import React, { useState } from 'react';
import {
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  Award,
  Compass,
  ClipboardList,
  CheckCircle2,
  BookOpen,
  BookMarked,
  Users,
  CheckSquare,
  X,
  ArrowLeft,
  Cpu,
  Kanban,
  Clock,
  MessageSquare,
  FileText,
  UserCheck,
  FileCheck2,
  Calendar,
  TableProperties
} from 'lucide-react';

export default function LandingPage({ onSelectRole }) {
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [signInModalOpen, setSignInModalOpen] = useState(false);

  const guideSteps = {
    student: [
      {
        step: '01',
        title: 'Blueprint Setup & Team Split',
        points: [
          'Sign in to the Student Portal and open Create New Project',
          'Enter your problem statement, domain, and skill level',
          'Generate system architecture, core modules, and sprint tasks',
          'Save the blueprint to load it across Workspace, Kanban, and Thesis',
          'Open Team Split to assign roles, owned modules, and % shares totaling 100%'
        ],
        example: 'Idea: "Smart Queue Predictor" -> React + FastAPI + MongoDB | Split: 60% / 40%',
        icon: ClipboardList
      },
      {
        step: '02',
        title: 'Sprints, Logs & References',
        points: [
          'Move tasks across To Do, In Progress, and Done on Roadmap & Tasks',
          'Log bi-weekly completion %, current project phase, hours, and blockers',
          'Save research papers and links in References and copy formatted IEEE citations',
          'Use AI Mentor Chat to test design trade-offs, debug issues, and prep viva Q&A'
        ],
        example: '22 hrs logged | Backend APIs (55%) | [1] A. Sharma et al., IEEE Access, 2026',
        icon: CheckCircle2
      },
      {
        step: '03',
        title: 'Readiness Audit & Thesis Export',
        points: [
          'Check off every item in Readiness Checklist (approval, testing, demo, exports)',
          'Review faculty feedback and address any revision notes or resubmit revisions',
          'Edit and verify all 14 sections in Thesis & Export',
          'Download the final formatted report in PDF or Word (.docx)'
        ],
        example: '100% Readiness Checklist -> 14-Section Report exported (.pdf / .docx)',
        icon: BookOpen
      }
    ],
    faculty: [
      {
        step: '01',
        title: 'Blueprint Review & Resubmissions',
        points: [
          'Select a project in Evaluation Portal, review AI summaries, and check blueprints',
          'Assign Approved, Needs Revision, or Rejected with clear remarks',
          'Review updated submissions after students resubmit revisions'
        ],
        example: 'Needs Revision -> Student updates & resubmits -> Re-evaluated cleanly',
        icon: ClipboardList
      },
      {
        step: '02',
        title: 'Progress Tracker, Thesis & Schedule',
        points: [
          'Track student sprint completion %, phases, and notes in Student Progress Tracker',
          'Audit 14-section manuscripts in Thesis Checker and post section remarks',
          'Assign review dates, time slots, and venues in Viva Schedule & Slots'
        ],
        example: 'Final Viva Slot: Dec 12 (10:00 AM) • Lab 302 + Noticeboard alert',
        icon: Calendar
      },
      {
        step: '03',
        title: 'Viva Rubric & Marks Sheet',
        points: [
          'Select or add a project in Viva & Defense Rubric and customize dimensions',
          'Score dimensions with automatic committee verdicts (Excellent, Satisfactory, Re-examination)',
          'View all results in Viva Marks Sheet and export the marksheet as CSV'
        ],
        example: '44 / 50 (88%) -> Auto Verdict: Excellent -> Exported to Viva_Marks_Sheet.csv',
        icon: Award
      }
    ]
  };

  const capabilities = [
    {
      title: 'Multi-Agent Blueprint Generator',
      desc: 'Converts rough capstone problem statements into structured system architecture, core modules, deliverables, and milestone tasks.',
      icon: Cpu
    },
    {
      title: 'Kanban & Sprint Tracking',
      desc: 'Organize engineering tasks across To Do, In Progress, and Done while tracking phase progress and completion percentage.',
      icon: Kanban
    },
    {
      title: 'Student Progress Tracker',
      desc: 'Monitor real-time project completion %, current phases, update timestamps, and progress notes across student groups.',
      icon: Clock
    },
    {
      title: 'AI Mentor & Viva Defense Prep',
      desc: 'Discuss design trade-offs, debug implementation bottlenecks, and rehearse technical defense questions before evaluation.',
      icon: MessageSquare
    },
    {
      title: 'Final Report & Thesis Checker',
      desc: 'Inspect 14-section manuscripts, run AI structural and citation audits, post section revision comments, and export PDF/DOCX.',
      icon: FileCheck2
    },
    {
      title: 'Literature & References Manager',
      desc: 'Organize research papers, documentation links, and formatted IEEE citations per project to paste straight into your thesis.',
      icon: BookMarked
    },
    {
      title: 'Viva Marks Sheet & CSV Export',
      desc: 'View consolidated viva scores across evaluation dimensions, filter by verdict, and export the marksheet as CSV.',
      icon: TableProperties
    },
    {
      title: 'Viva Schedule & Slots',
      desc: 'Assign review rounds, dates, time slots, and rooms or meeting links—with optional publishing to the Noticeboard.',
      icon: Calendar
    },
    {
      title: 'Evaluation, Resubmission & Rubric',
      desc: 'Review blueprints with AI summaries, handle revision resubmissions, and score defenses with automatic committee verdicts.',
      icon: UserCheck
    }
  ];

  const lifecycleStages = [
    {
      stage: 'Stage 01',
      label: 'Blueprint & Evaluation',
      detail: 'Generate scope, review proposals, and handle revisions'
    },
    {
      stage: 'Stage 02',
      label: 'Sprints & Progress',
      detail: 'Track tasks, completion %, team splits, and references'
    },
    {
      stage: 'Stage 03',
      label: 'Thesis & Schedule',
      detail: 'Audit 14-section reports and assign viva time slots'
    },
    {
      stage: 'Stage 04',
      label: 'Viva Rubric & Marks',
      detail: 'Score defenses with auto verdicts and export marksheets'
    }
  ];

  const rubricItems = [
    {
      score: '10 Marks',
      title: 'System Architecture & Design',
      desc: 'Clarity of problem formulation, modular component design, data flow, and stack justification.'
    },
    {
      score: '20 Marks',
      title: 'Implementation & Execution',
      desc: 'Working functionality, milestone completion, bi-weekly consistency, and blocker resolution.'
    },
    {
      score: '10 Marks',
      title: 'Demonstration & Documentation',
      desc: 'Live walkthrough quality, edge-case handling, and completeness of the 14-section report.'
    },
    {
      score: '10 Marks',
      title: 'Viva Defense & Q&A',
      desc: 'Technical depth, accuracy in answering panel questions, and understanding of design trade-offs.'
    }
  ];

  const openGuideModal = () => {
    setSignInModalOpen(false);
    setSelectedGuide(null);
    setGuideModalOpen(true);
  };

  const closeGuideModal = () => {
    setGuideModalOpen(false);
    setSelectedGuide(null);
  };

  const openSignInModal = () => {
    setGuideModalOpen(false);
    setSelectedGuide(null);
    setSignInModalOpen(true);
  };

  const closeSignInModal = () => {
    setSignInModalOpen(false);
  };

  const handleRoleChoice = (role) => {
    setSignInModalOpen(false);
    if (onSelectRole) {
      onSelectRole(role);
    }
  };

  const activeSteps = selectedGuide ? guideSteps[selectedGuide] : [];

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-hidden transition-colors">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.08),_transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.16),_transparent_60%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(148,163,184,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.12)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* Top Navigation */}
      <header className="relative z-10 w-full px-6 sm:px-10 py-4 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/95 backdrop-blur-xs transition-colors">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/20 shrink-0">
            <GraduationCap className="w-5 h-5 stroke-[2.25]" />
          </div>
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 leading-none">
              Academic Portal
            </span>
            <span className="block text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight mt-0.5 truncate">
              Project &amp; Mentorship Hub
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openGuideModal}
            className={`text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
              guideModalOpen
                ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                : 'text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            Guide
          </button>

          <button
            type="button"
            onClick={openSignInModal}
            className={`text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
              signInModalOpen
                ? 'bg-blue-700 text-white border-blue-700'
                : 'text-white bg-blue-600 hover:bg-blue-700 border-blue-600 shadow-xs'
            }`}
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Sign In Role Chooser Modal */}
      {signInModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 my-auto">
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Portal Access
                </span>
                <h2 className="text-2xl sm:text-[1.75rem] font-extrabold text-slate-900 dark:text-white mt-1 leading-tight">
                  Choose Portal to Sign In
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                  Select your role to sign in or create an account for the academic portal.
                </p>
              </div>
              <button
                type="button"
                onClick={closeSignInModal}
                className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                aria-label="Close sign in modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleRoleChoice('student')}
                className="p-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-left shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 stroke-[2.25]" />
                </div>
                <div>
                  <div className="text-lg font-bold leading-snug">Student Sign In</div>
                  <p className="mt-1 text-sm text-blue-100 leading-relaxed">
                    Generate blueprints, track sprints, resubmit revisions, and export reports.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChoice('faculty')}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 hover:bg-blue-50/70 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 text-left transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 stroke-[2.25]" />
                </div>
                <div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white leading-snug">Faculty Sign In</div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Evaluate blueprints, check theses, schedule vivas, and manage marksheets.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guide Modal Popup */}
      {guideModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div
            className={`w-full ${
              selectedGuide ? 'max-w-5xl' : 'max-w-xl'
            } rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 my-auto max-h-[90vh] overflow-y-auto`}
          >
            {!selectedGuide ? (
              <>
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                      Guide
                    </span>
                    <h2 className="text-2xl sm:text-[1.75rem] font-extrabold text-slate-900 dark:text-white mt-1 leading-tight">
                      Choose a Guide
                    </h2>
                    <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                      Select whether you want to view the step-by-step workflow for students or faculty.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeGuideModal}
                    className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    aria-label="Close modal"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setSelectedGuide('student')}
                    className="p-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-left shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 stroke-[2.25]" />
                    </div>
                    <div>
                      <div className="text-lg font-bold leading-snug">Student Guide</div>
                      <p className="mt-1 text-sm text-blue-100 leading-relaxed">
                        Blueprints, team splits, references, revision resubmission, and report export.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedGuide('faculty')}
                    className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 hover:bg-blue-50/70 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 text-left transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 stroke-[2.25]" />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white leading-snug">Faculty Guide</div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Evaluations, progress tracking, thesis checker, viva schedule &amp; marksheet.
                      </p>
                    </div>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200/80 dark:border-slate-800 mb-6">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                      Guide
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {selectedGuide === 'student'
                        ? 'Student Step-by-Step Guide'
                        : 'Faculty Step-by-Step Guide'}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedGuide(null)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-200 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Change Role</span>
                    </button>
                    <button
                      type="button"
                      onClick={closeGuideModal}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Close</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {activeSteps.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={`${selectedGuide}-${item.step}`}
                        className="p-5 sm:p-6 rounded-2xl bg-slate-50/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between text-left"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/90 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                              <Icon className="w-5 h-5 stroke-[2.25]" />
                            </div>
                            <span className="text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/90 border border-blue-200/60 dark:border-blue-800/70 px-3 py-1 rounded-lg">
                              Step {item.step}
                            </span>
                          </div>

                          <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                            {item.title}
                          </h3>

                          <ul className="mt-3.5 space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                            {item.points.map((point, idx) => (
                              <li key={idx} className="leading-snug">
                                {point}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-5 pt-3.5 border-t border-slate-200/80 dark:border-slate-700">
                          <p className="text-xs font-semibold text-blue-800 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/80 border border-blue-200/60 dark:border-blue-800/70 px-3 py-2 rounded-xl leading-snug">
                            {item.example}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Long-Form Landing Content */}
      <main className="relative z-10 flex-1 px-6 sm:px-10 py-14 max-w-6xl mx-auto w-full space-y-20">
        {/* 1. Hero Section */}
        <section className="text-center flex flex-col items-center pt-2">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-100 dark:border-blue-800 text-blue-800 dark:text-blue-300 mb-6">
            <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold tracking-wide">
              University Project &amp; Viva Management Portal
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.16] max-w-4xl">
            AI Guided Project Progress Tracking Platform{' '}
            <span className="text-blue-600 dark:text-blue-400">with Planning &amp; Mentorship Assistance</span>
          </h1>

          <p className="mt-4 text-base sm:text-lg font-semibold text-blue-700 dark:text-blue-300">
            From Project Idea to Final Viva Defense
          </p>

          <p className="mt-4 text-sm sm:text-base font-normal text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Transform raw project ideas into structured architectures, manage revision resubmissions,
            audit 14-section reports, schedule vivas, track marksheets, and export formatted documents.
          </p>

          <div className="mt-8 flex items-center justify-center w-full sm:w-auto">
            <button
              type="button"
              onClick={openSignInModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm sm:text-base shadow-md shadow-blue-600/20 hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <span>Get Started &amp; Sign In</span>
              <ArrowRight className="w-4 h-4 stroke-[2.25]" />
            </button>
          </div>

          {/* 4 Key Highlights in One Row */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full max-w-5xl text-left">
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4 h-4 stroke-[2.25]" />
              </div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                Thesis &amp; Report Checker
              </span>
            </div>

            <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <TableProperties className="w-4 h-4 stroke-[2.25]" />
              </div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                Viva Marks Sheet
              </span>
            </div>

            <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 stroke-[2.25]" />
              </div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                Viva Schedule &amp; Slots
              </span>
            </div>

            <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 stroke-[2.25]" />
              </div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                50-Mark Viva Rubric
              </span>
            </div>
          </div>
        </section>

        {/* 2. Project Lifecycle Strip */}
        <section className="rounded-3xl bg-slate-50/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                End-to-End Progression
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                From Raw Concept to Final Evaluation
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md md:text-right">
              Structured checkpoints for both student execution and mentor oversight.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {lifecycleStages.map((item) => (
              <div
                key={item.stage}
                className="p-5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs flex flex-col justify-start"
              >
                <span className="inline-block w-fit text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/90 border border-blue-200/60 dark:border-blue-800/70 px-2.5 py-1 rounded-lg">
                  {item.stage}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-3">{item.label}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Core Platform Capabilities */}
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-8">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Platform Modules
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                Everything Needed for Capstone Planning &amp; Mentorship
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md md:text-right">
              Built to keep blueprints, revision resubmissions, progress logs, thesis audits, viva
              schedules, and marksheets organized in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-700 shadow-2xs transition-colors flex flex-col justify-start"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4 shrink-0">
                    <Icon className="w-5 h-5 stroke-[2.25]" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">{cap.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. 50-Mark Viva & Evaluation Rubric Breakdown */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Assessment Framework
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                Standard 50-Mark Viva Rubric
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md md:text-right">
              Clear evaluation criteria with automatic verdict calculation and customizable dimensions.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {rubricItems.map((item) => (
              <div
                key={item.title}
                className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex flex-col justify-start"
              >
                <span className="inline-block w-fit text-xs font-extrabold uppercase tracking-wide text-blue-700 dark:text-blue-300 bg-blue-100/70 dark:bg-blue-950/90 border border-blue-200/60 dark:border-blue-800/70 px-3 py-1 rounded-lg">
                  {item.score}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-3 leading-snug">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Bottom CTA Banner */}
        <section className="rounded-3xl bg-blue-600 dark:bg-blue-700 text-white p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg shadow-blue-600/15">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
              Get Started
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 leading-tight">
              Ready to Build, Track, and Defend Your Project?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-blue-100 leading-relaxed">
              Sign in as a student or faculty member to access blueprints, progress logs, thesis
              checkers, viva schedules, and marksheets.
            </p>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={openSignInModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-semibold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Sign In to Portal</span>
              <ArrowRight className="w-4 h-4 stroke-[2.25]" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full px-6 sm:px-10 py-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/95 flex flex-col sm:flex-row items-center justify-between text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 gap-2 transition-colors">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            From Project Idea to Final Viva Defense
          </span>
        </div>
        <div>
          Departmental Project &amp; Evaluation System
        </div>
      </footer>
    </div>
  );
}