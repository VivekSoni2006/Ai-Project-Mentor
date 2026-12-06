import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  ClipboardCheck,
  Send,
  Eye,
  Layers,
  Code2,
  Calendar,
  ShieldAlert,
  FileText,
  X,
  Sparkles,
  Bot,
  User,
  Search,
  MessageSquare,
  CheckCircle2,
  Copy,
  Check,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  FolderGit2
} from 'lucide-react';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const SECTION_NAMES = {
  idea: 'Feasibility & Academic Merit',
  scope: 'Scope & Deliverables',
  tech: 'Technology Stack',
  plan: 'Time Planning & Milestones',
  risk: 'Risk Mitigation',
  thesis: 'Thesis Documentation Outline'
};

const QUICK_REMARKS = {
  Approved:
    'Scope, architecture, and milestone plan are well-defined. Proceed with core implementation and log bi-weekly updates.',
  'Needs Revision':
    'Please narrow the MVP scope, clarify system data flow, and address the flagged module details before resubmitting.',
  Rejected:
    'Current problem statement and technical scope are not feasible within the semester timeline. Please propose a revised topic.'
};

function getProjKey(proj) {
  return String(proj?.project_details?.name || proj?.name || '').trim().toLowerCase();
}

function getExistingReviewFromProject(proj) {
  if (!proj) return null;
  const rawStatus = String(proj.approval_status || '').trim();
  const rawComments = String(proj.faculty_feedback || '').trim();
  const hasDecidedStatus =
    rawStatus && !['pending review', 'pending'].includes(rawStatus.toLowerCase());

  if (hasDecidedStatus || rawComments) {
    return {
      projectName: proj.project_details?.name || proj.name || 'Untitled',
      status: rawStatus || 'Pending Review',
      comments: rawComments
    };
  }
  return null;
}

function getStatusBadgeClasses(pStatus = '') {
  const s = String(pStatus).toLowerCase();
  if (s.includes('approved')) {
    return 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
  }
  if (s.includes('revision')) {
    return 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
  }
  if (s.includes('rejected')) {
    return 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
  }
  return 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800';
}

function FormattedContent({ text }) {
  if (!text) {
    return (
      <p className="text-slate-400 dark:text-slate-500 italic text-sm">
        No content recorded.
      </p>
    );
  }

  const lines = text.split('\n');
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (
          (trimmed.startsWith('**') && trimmed.endsWith('**') && trimmed.length < 90) ||
          trimmed.match(/^\*{0,2}\d+\.\s+.*?\*{0,2}$/)
        ) {
          const cleanHeading = trimmed.replace(/\*\*/g, '').replace(/^#+\s*/, '');
          return (
            <h4
              key={idx}
              className="text-base font-black text-slate-900 dark:text-white pt-3 pb-1 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2"
            >
              <span className="w-1.5 h-4 bg-blue-600 rounded-full inline-block" />
              {cleanHeading}
            </h4>
          );
        }

        if (trimmed.startsWith('*') || trimmed.startsWith('-') || trimmed.startsWith('•')) {
          const cleanBullet = trimmed.replace(/^[*\-•]\s*/, '');
          const formatted = cleanBullet.replace(
            /\*\*(.*?)\*\*/g,
            '<strong class="text-slate-900 dark:text-white">$1</strong>'
          );
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="text-blue-500 dark:text-blue-400 font-black mt-1">•</span>
              <p
                className="flex-1 text-[15px] text-slate-700 dark:text-slate-300"
                dangerouslySetInnerHTML={{ __html: formatted }}
              />
            </div>
          );
        }

        const formatted = trimmed.replace(
          /\*\*(.*?)\*\*/g,
          '<strong class="text-slate-900 dark:text-white">$1</strong>'
        );
        return (
          <p
            key={idx}
            className="text-[15px] text-slate-700 dark:text-slate-300"
            dangerouslySetInnerHTML={{ __html: formatted }}
          />
        );
      })}
    </div>
  );
}

export default function FacultyReviewPage({ user, selectedProject, onClearSelectedProject }) {
  const [blueprints, setBlueprints] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [hasChosenProject, setHasChosenProject] = useState(Boolean(selectedProject));
  const [status, setStatus] = useState('Approved');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReview, setSubmittedReview] = useState(() =>
    getExistingReviewFromProject(selectedProject)
  );
  const [errorMessage, setErrorMessage] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [verdictFilter, setVerdictFilter] = useState('ALL');
  const [copiedSummary, setCopiedSummary] = useState(false);

  // AI Summary State
  const [aiSummary, setAiSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  // Modal State
  const [showFullBlueprintModal, setShowFullBlueprintModal] = useState(false);
  const [modalTab, setModalTab] = useState('idea');

  // Thesis Revision Comments State
  const [sectionComment, setSectionComment] = useState('');
  const [savingComment, setSavingComment] = useState(false);
  const [commentStatusMsg, setCommentStatusMsg] = useState('');

  const handleSaveSectionComment = async () => {
    if (!sectionComment.trim() || !activeProject) return;
    try {
      setSavingComment(true);
      const secName = SECTION_NAMES[modalTab] || modalTab;
      const projName = activeProject.project_details?.name || activeProject.name || '';
      await axios.post(`${API_BASE}/api/faculty/thesis-comment`, {
        project_name: projName,
        faculty_email: user?.email || 'faculty@university.edu',
        section: secName,
        comment: sectionComment.trim()
      });
      setCommentStatusMsg('Revision comment saved!');
      const newComment = {
        faculty_email: user?.email || 'faculty@university.edu',
        section: secName,
        comment: sectionComment.trim(),
        created_at: 'Recent'
      };
      setActiveProject((prev) => ({
        ...prev,
        thesis_comments: [...(prev?.thesis_comments || []), newComment]
      }));
      setSectionComment('');
      setTimeout(() => setCommentStatusMsg(''), 4000);
    } catch (err) {
      console.error('Failed to submit thesis comment:', err);
    } finally {
      setSavingComment(false);
    }
  };

  const fetchBlueprints = async (preferredKey = '') => {
    try {
      const res = await axios.get(`${API_BASE}/api/faculty/blueprints`);
      const data = Array.isArray(res.data) ? res.data : [];
      setBlueprints(data);

      const targetKey =
        preferredKey || (activeProject ? getProjKey(activeProject) : '');
      if (targetKey) {
        const matched = data.find((item) => getProjKey(item) === targetKey);
        if (matched) {
          setActiveProject(matched);
          setStatus(matched.approval_status || 'Approved');
          setFeedback(matched.faculty_feedback || '');
          setSubmittedReview((prev) => prev || getExistingReviewFromProject(matched));
        }
      }
    } catch (err) {
      console.error('Failed to load blueprints:', err);
    }
  };

  useEffect(() => {
    fetchBlueprints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedProject) {
      setActiveProject(selectedProject);
      setStatus(selectedProject.approval_status || 'Approved');
      setFeedback(selectedProject.faculty_feedback || '');
      setSubmittedReview(getExistingReviewFromProject(selectedProject));
      setAiSummary('');
      setErrorMessage('');
      setHasChosenProject(true);
    } else {
      setHasChosenProject(false);
      setActiveProject(null);
      setSubmittedReview(null);
    }
  }, [selectedProject]);

  const handleSelectProject = (proj) => {
    setActiveProject(proj);
    setStatus(proj.approval_status || 'Approved');
    setFeedback(proj.faculty_feedback || '');
    setSubmittedReview(getExistingReviewFromProject(proj));
    setErrorMessage('');
    setAiSummary('');
    setCopiedSummary(false);
    setHasChosenProject(true);
  };

  const handleBackToProjectPicker = () => {
    setHasChosenProject(false);
    setSubmittedReview(null);
    setErrorMessage('');
    setAiSummary('');
    if (typeof onClearSelectedProject === 'function') {
      onClearSelectedProject();
    }
  };

  const handleVerdictSelect = (opt) => {
    setStatus(opt);
    if (!feedback.trim() && QUICK_REMARKS[opt]) {
      setFeedback(QUICK_REMARKS[opt]);
    }
  };

  const handleCopySummary = async () => {
    if (!aiSummary) return;
    try {
      await navigator.clipboard.writeText(aiSummary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleGenerateSummary = async () => {
    if (!activeProject) return;
    setSummarizing(true);
    try {
      const res = await axios.post(`${API_BASE}/api/faculty/summarize`, {
        name: activeProject.project_details?.name || activeProject.name,
        problem: activeProject.project_details?.problem_statement || '',
        idea_eval: activeProject.idea_evaluation || '',
        scope_def: activeProject.scope_definition || ''
      });
      setAiSummary(res.data?.summary || 'Summary generated successfully.');
    } catch (err) {
      console.error('Failed to generate summary:', err);
      setAiSummary('Failed to generate AI executive summary.');
    } finally {
      setSummarizing(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!activeProject) return;
    setSubmitting(true);
    setErrorMessage('');

    const projectName = activeProject.project_details?.name || activeProject.name;
    const projKey = getProjKey(activeProject);
    const trimmedFeedback = feedback.trim();

    try {
      await axios.post(`${API_BASE}/api/faculty/review`, {
        project_name: projectName,
        status: status,
        comments: trimmedFeedback
      });

      const updatedProject = {
        ...activeProject,
        approval_status: status,
        faculty_feedback: trimmedFeedback
      };
      setActiveProject(updatedProject);
      setBlueprints((prev) =>
        prev.map((item) => (getProjKey(item) === projKey ? updatedProject : item))
      );
      setSubmittedReview({
        projectName,
        status,
        comments: trimmedFeedback
      });
      await fetchBlueprints(projKey);
    } catch (err) {
      console.error('Failed to submit review:', err);
      setErrorMessage('Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const currentDetails = activeProject?.project_details || {};
  const currentName = currentDetails.name || activeProject?.name || 'Untitled';
  const currentDomain = currentDetails.domain || 'Engineering';
  const recordedVerdict = activeProject?.approval_status || 'Pending Review';

  const filteredBlueprints = useMemo(() => {
    return blueprints.filter((p) => {
      const name = (p.project_details?.name || p.name || '').toLowerCase();
      const email = (p.user_email || '').toLowerCase();
      const domain = (p.project_details?.domain || p.domain || '').toLowerCase();
      const q = searchFilter.trim().toLowerCase();
      const matchesQuery = !q || name.includes(q) || email.includes(q) || domain.includes(q);

      const pStatus = String(p.approval_status || 'Pending Review').toLowerCase();
      if (verdictFilter === 'PENDING') {
        return matchesQuery && pStatus.includes('pending');
      }
      if (verdictFilter === 'REVISION') {
        return matchesQuery && pStatus.includes('revision');
      }
      if (verdictFilter === 'APPROVED') {
        return matchesQuery && pStatus.includes('approved');
      }
      return matchesQuery;
    });
  }, [blueprints, searchFilter, verdictFilter]);

  const filterChips = [
    { id: 'ALL', label: 'All', count: blueprints.length },
    {
      id: 'PENDING',
      label: 'Pending',
      count: blueprints.filter((p) =>
        String(p.approval_status || 'Pending Review').toLowerCase().includes('pending')
      ).length
    },
    {
      id: 'REVISION',
      label: 'Needs Revision',
      count: blueprints.filter((p) =>
        String(p.approval_status || '').toLowerCase().includes('revision')
      ).length
    },
    {
      id: 'APPROVED',
      label: 'Approved',
      count: blueprints.filter((p) =>
        String(p.approval_status || '').toLowerCase().includes('approved')
      ).length
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 sm:p-10 max-w-7xl mx-auto space-y-8 transition-colors">
      {/* Page Header */}
      <div className="pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-black uppercase tracking-wider mb-2">
            <ClipboardCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Faculty Evaluation Desk
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Review &amp; Evaluate Blueprints
          </h1>
          <p className="text-base font-medium text-slate-500 dark:text-slate-400 mt-1">
            {hasChosenProject
              ? 'Evaluate engineering rigor, review AI summaries, and issue academic decisions.'
              : 'Select a student project submission first to open its evaluation workspace.'}
          </p>
        </div>

        {hasChosenProject && (
          <button
            type="button"
            onClick={handleBackToProjectPicker}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer self-start sm:self-auto shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Change Project</span>
          </button>
        )}
      </div>

      {/* Step 1: Select a Project First */}
      {!hasChosenProject || !activeProject ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Select a Project to Evaluate
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Choose a project submission below to open its blueprint summary, scope, and verdict form.
              </p>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search project, domain, student..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-bold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filterChips.map((chip) => {
              const active = verdictFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setVerdictFilter(chip.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {chip.label} ({chip.count})
                </button>
              );
            })}
          </div>

          {filteredBlueprints.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-10 text-center space-y-2">
              <FolderGit2 className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                No project submissions match your filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredBlueprints.map((p, idx) => {
                const pName = p.project_details?.name || p.name || 'Untitled';
                const pDomain = p.project_details?.domain || p.domain || 'Engineering';
                const pStatus = p.approval_status || 'Pending Review';

                return (
                  <div
                    key={`${getProjKey(p)}-${idx}`}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 transition-all flex flex-col justify-between gap-4 shadow-2xs"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 truncate">
                          {pDomain}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 uppercase tracking-wider ${getStatusBadgeClasses(
                            pStatus
                          )}`}
                        >
                          {pStatus}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {pName}
                      </h3>

                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                        <User className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{p.user_email || 'student@portal.edu'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectProject(p)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer"
                    >
                      <span>Open Evaluation</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Step 2: Selected Project Evaluation Desk */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xs space-y-6">
          {/* Project Head & Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {currentName}
              </h2>
              <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                <span className="text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800 px-3 py-1 rounded-lg font-black">
                  {currentDomain}
                </span>
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-lg font-semibold">
                  Submitter: {activeProject.user_email}
                </span>
                <span
                  className={`px-3 py-1 rounded-lg uppercase tracking-wider ${getStatusBadgeClasses(
                    recordedVerdict
                  )}`}
                >
                  {recordedVerdict}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFullBlueprintModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-black text-xs shadow-2xs border border-slate-700 transition-all cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                View Full Blueprint
              </button>
            </div>
          </div>

          {/* Review Already Submitted View vs Evaluation Form */}
          {submittedReview ? (
            <div className="rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800 p-6 sm:p-7 space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      Review Already Submitted
                    </span>
                    <span
                      className={`text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md ${getStatusBadgeClasses(
                        submittedReview.status
                      )}`}
                    >
                      {submittedReview.status}
                    </span>
                  </div>

                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    Review Already Submitted for {submittedReview.projectName}
                  </h3>

                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Current recorded verdict:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {submittedReview.status}
                    </strong>
                    . Click below to submit another review or update remarks.
                  </p>

                  {submittedReview.comments && (
                    <div className="mt-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 text-sm text-slate-700 dark:text-slate-200">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                        Recorded Remarks
                      </span>
                      {submittedReview.comments}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittedReview(null)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Submit Another Review</span>
                </button>

                <button
                  type="button"
                  onClick={handleBackToProjectPicker}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Select Another Project</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Instant AI Executive Summary Card */}
              <div className="bg-gradient-to-br from-indigo-50/90 via-blue-50/50 to-white dark:from-slate-800/80 dark:via-slate-800/60 dark:to-slate-900 border border-indigo-200/80 dark:border-slate-700/80 rounded-3xl p-6 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200">
                    <Bot className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="text-base font-black tracking-tight">
                      AI Executive Summary for Faculty
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {aiSummary && (
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-indigo-200 dark:border-slate-700 font-bold text-xs transition-all cursor-pointer"
                      >
                        {copiedSummary ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleGenerateSummary}
                      disabled={summarizing}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {summarizing ? 'Analyzing...' : aiSummary ? 'Regenerate' : 'Summarize Blueprint'}
                    </button>
                  </div>
                </div>

                {aiSummary ? (
                  <div className="pt-2 border-t border-indigo-100 dark:border-slate-700">
                    <FormattedContent text={aiSummary} />
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Short on time? Click <strong>Summarize Blueprint</strong> to let the AI summarize feasibility, deliverables, and a verdict recommendation in 4 bullet points.
                  </p>
                )}
              </div>

              {/* Student Problem Statement */}
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Student Problem Formulation
                </span>
                <p className="text-[15px] font-medium text-slate-700 dark:text-slate-300 leading-relaxed max-h-36 overflow-y-auto">
                  {currentDetails.problem_statement || 'No description provided.'}
                </p>
              </div>

              {/* Snapshots */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-indigo-50/40 dark:bg-slate-800/60 border border-indigo-100/90 dark:border-slate-800">
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block mb-2">
                    Academic Merit &amp; Feasibility
                  </span>
                  <div className="max-h-48 overflow-y-auto pr-1">
                    <FormattedContent text={activeProject.idea_evaluation} />
                  </div>
                </div>
                <div className="p-5 rounded-2xl bg-emerald-50/40 dark:bg-slate-800/60 border border-emerald-100/90 dark:border-slate-800">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block mb-2">
                    Scope &amp; Features
                  </span>
                  <div className="max-h-48 overflow-y-auto pr-1">
                    <FormattedContent text={activeProject.scope_definition} />
                  </div>
                </div>
              </div>

              {/* Review Action Form */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    Evaluation Verdict
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {['Approved', 'Needs Revision', 'Pending Review', 'Rejected'].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleVerdictSelect(opt)}
                        className={`py-3 px-4 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                          status === opt
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Faculty Remarks &amp; Revision Notes
                    </label>
                    {QUICK_REMARKS[status] && (
                      <button
                        type="button"
                        onClick={() => setFeedback(QUICK_REMARKS[status])}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Insert {status} Template</span>
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Enter actionable remarks or instructions for the student..."
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl text-[15px] font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all resize-none"
                  />
                </div>

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSubmitReview}
                  disabled={submitting}
                  className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Recording Verdict...' : 'Submit Official Review'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* FULL BLUEPRINT MODAL WITH PARSED FORMATTING */}
      {showFullBlueprintModal && activeProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/80 border border-blue-100 dark:border-blue-800 px-2.5 py-1 rounded-md">
                  {currentDomain}
                </span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-2">
                  {currentName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFullBlueprintModal(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-6 gap-2 overflow-x-auto">
              {[
                { id: 'idea', label: '1. Feasibility', icon: ClipboardCheck },
                { id: 'scope', label: '2. Scope', icon: Layers },
                { id: 'tech', label: '3. Tech Stack', icon: Code2 },
                { id: 'plan', label: '4. Roadmap', icon: Calendar },
                { id: 'risk', label: '5. Risks', icon: ShieldAlert },
                { id: 'thesis', label: '6. Thesis Outline', icon: FileText }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = modalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setModalTab(tab.id)}
                    className={`flex items-center gap-2 py-3 px-4 text-xs font-black border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-blue-600 text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-900 shadow-2xs'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-8 overflow-y-auto max-h-[60vh] space-y-4 bg-white dark:bg-slate-900">
              {modalTab === 'idea' && <FormattedContent text={activeProject.idea_evaluation} />}
              {modalTab === 'scope' && <FormattedContent text={activeProject.scope_definition} />}
              {modalTab === 'tech' && <FormattedContent text={activeProject.technology_stack} />}
              {modalTab === 'plan' && (
                <FormattedContent
                  text={activeProject.time_planning || activeProject.timeline_milestones}
                />
              )}
              {modalTab === 'risk' && <FormattedContent text={activeProject.risk_assessment} />}
              {modalTab === 'thesis' && (
                <FormattedContent
                  text={activeProject.thesis_format || activeProject.documentation_plan}
                />
              )}

              <div className="pt-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 -mx-8 -mb-8 p-6 rounded-b-3xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Leave Thesis Revision Comment:{' '}
                      <span className="text-amber-700 dark:text-amber-400">
                        {SECTION_NAMES[modalTab] || 'Section'}
                      </span>
                    </span>
                  </div>
                  {commentStatusMsg && (
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                      {commentStatusMsg}
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <textarea
                    rows={2}
                    value={sectionComment}
                    onChange={(e) => setSectionComment(e.target.value)}
                    placeholder={`Specify required revisions or feedback for ${
                      SECTION_NAMES[modalTab] || 'this section'
                    }...`}
                    className="flex-1 p-3.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-amber-500/20 transition-all resize-none shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={handleSaveSectionComment}
                    disabled={savingComment || !sectionComment.trim()}
                    className="px-5 py-3 bg-amber-600 hover:bg-amber-500 text-white font-black text-xs rounded-xl shadow-2xs transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap self-stretch sm:self-auto flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {savingComment ? 'Saving...' : 'Submit Revision'}
                  </button>
                </div>

                {activeProject?.thesis_comments &&
                  activeProject.thesis_comments.filter(
                    (c) => c.section === (SECTION_NAMES[modalTab] || modalTab)
                  ).length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Previous Revision Comments for this Section:
                      </span>
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {activeProject.thesis_comments
                          .filter((c) => c.section === (SECTION_NAMES[modalTab] || modalTab))
                          .map((cm, cIdx) => (
                            <div
                              key={cIdx}
                              className="p-2.5 bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/60 rounded-xl text-xs text-slate-700 dark:text-slate-300 flex items-start justify-between gap-2"
                            >
                              <span className="font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                                &ldquo;{cm.comment}&rdquo;
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                                {cm.created_at || 'Recent'}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex justify-end">
              <button
                type="button"
                onClick={() => setShowFullBlueprintModal(false)}
                className="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-black cursor-pointer hover:bg-slate-800 dark:hover:bg-slate-700 transition-all"
              >
                Close Blueprint
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}