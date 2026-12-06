import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  FileCheck2,
  Search,
  Sparkles,
  Send,
  Download,
  User,
  ArrowLeft,
  ArrowRight,
  MessageSquare,
  CheckCircle2,
  FileText,
  ChevronDown,
  Check,
  RotateCcw
} from 'lucide-react';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const REPORT_SECTIONS = [
  '1. Abstract',
  '2. Introduction',
  '3. Problem Statement',
  '4. Objectives',
  '5. Literature Review',
  '6. Methodology',
  '7. System Architecture',
  '8. Technologies',
  '9. Implementation',
  '10. Testing & Validation',
  '11. Results & Discussions',
  '12. Future Scope',
  '13. Conclusion',
  '14. References'
];

function getProjName(proj, idx = 0) {
  return proj?.project_details?.name || proj?.name || `Project ${idx + 1}`;
}

function getProjDomain(proj) {
  return proj?.project_details?.domain || proj?.domain || 'Computer Engineering';
}

export default function FacultyThesisCheckerPage({ user }) {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [manuscript, setManuscript] = useState('');
  const [loadingReport, setLoadingReport] = useState(false);

  const [verificationResult, setVerificationResult] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Multi-section selection + combined or per-section notes
  const [selectedSections, setSelectedSections] = useState([
    '1. Abstract',
    '14. References'
  ]);
  const [sectionMenuOpen, setSectionMenuOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [perSectionMode, setPerSectionMode] = useState(false);
  const [perSectionNotes, setPerSectionNotes] = useState({});
  const [savingComment, setSavingComment] = useState(false);
  const [submittedRemarksSummary, setSubmittedRemarksSummary] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');

  const sectionDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (sectionDropdownRef.current && !sectionDropdownRef.current.contains(e.target)) {
        setSectionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const fetchProjects = async () => {
      setLoadingProjects(true);
      try {
        const res = await axios.get(`${API_BASE}/api/faculty/blueprints`);
        setProjects(Array.isArray(res.data) ? res.data : []);
      } catch {
        setProjects([]);
      } finally {
        setLoadingProjects(false);
      }
    };
    fetchProjects();
  }, []);

  const handleOpenProjectReport = async (proj) => {
    setSelectedProject(proj);
    setVerificationResult('');
    setSubmittedRemarksSummary(null);
    setErrorBanner('');
    setCommentText('');
    setPerSectionNotes({});
    setSectionMenuOpen(false);

    const existing = String(proj?.full_thesis_report || '').trim();
    if (existing) {
      setManuscript(existing);
      return;
    }

    setLoadingReport(true);
    setManuscript('');
    try {
      const pName = getProjName(proj);
      const res = await axios.get(`${API_BASE}/api/project/full-thesis`, {
        params: { project_name: pName }
      });
      const report = res.data?.report || '';
      setManuscript(report);
      setProjects((prev) =>
        prev.map((item) =>
          getProjName(item).toLowerCase() === pName.toLowerCase()
            ? { ...item, full_thesis_report: report }
            : item
        )
      );
    } catch {
      setManuscript('Unable to load or generate the 14-section thesis manuscript right now.');
    } finally {
      setLoadingReport(false);
    }
  };

  const handleRunVerification = async () => {
    if (!selectedProject || !manuscript.trim()) return;
    setVerifying(true);
    setVerificationResult('');
    try {
      const res = await axios.post(`${API_BASE}/api/faculty/verify-report`, {
        project_name: getProjName(selectedProject),
        manuscript_text: manuscript
      });
      setVerificationResult(res.data?.verification || 'Verification completed.');
    } catch {
      setVerificationResult('Failed to run AI compliance check. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const toggleSection = (sec) => {
    setSelectedSections((prev) =>
      prev.includes(sec) ? prev.filter((item) => item !== sec) : [...prev, sec]
    );
  };

  const handleSelectAllSections = () => {
    if (selectedSections.length === REPORT_SECTIONS.length) {
      setSelectedSections([]);
    } else {
      setSelectedSections([...REPORT_SECTIONS]);
    }
  };

  const handleSaveComment = async (e) => {
    e.preventDefault();
    if (!selectedProject || selectedSections.length === 0) return;

    const entriesToPost = perSectionMode
      ? selectedSections
          .map((sec) => ({
            section: sec,
            comment: String(perSectionNotes[sec] || '').trim()
          }))
          .filter((entry) => entry.comment.length > 0)
      : commentText.trim()
      ? selectedSections.map((sec) => ({
          section: sec,
          comment: commentText.trim()
        }))
      : [];

    if (entriesToPost.length === 0) return;

    setSavingComment(true);
    setErrorBanner('');

    const pName = getProjName(selectedProject);

    try {
      await Promise.all(
        entriesToPost.map((entry) =>
          axios.post(`${API_BASE}/api/faculty/thesis-comment`, {
            project_name: pName,
            faculty_email: user?.email || 'faculty@university.edu',
            section: entry.section,
            comment: entry.comment
          })
        )
      );

      const addedComments = entriesToPost.map((entry) => ({
        faculty_email: user?.email || 'faculty@university.edu',
        section: entry.section,
        comment: entry.comment,
        created_at: 'Just now'
      }));

      setSelectedProject((prev) => ({
        ...prev,
        thesis_comments: [...(prev?.thesis_comments || []), ...addedComments]
      }));
      setProjects((prev) =>
        prev.map((item) =>
          getProjName(item).toLowerCase() === pName.toLowerCase()
            ? { ...item, thesis_comments: [...(item?.thesis_comments || []), ...addedComments] }
            : item
        )
      );

      setSubmittedRemarksSummary({
        projectName: pName,
        count: addedComments.length,
        entries: addedComments
      });
      setCommentText('');
      setPerSectionNotes({});
    } catch {
      setErrorBanner('Could not save remarks. Please check backend connection.');
    } finally {
      setSavingComment(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!selectedProject) return;
    const pName = encodeURIComponent(getProjName(selectedProject));
    window.open(`${API_BASE}/api/export/thesis-pdf?project_name=${pName}`, '_blank');
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p, idx) => {
      const name = getProjName(p, idx).toLowerCase();
      const domain = getProjDomain(p).toLowerCase();
      const email = String(p.user_email || '').toLowerCase();
      return name.includes(q) || domain.includes(q) || email.includes(q);
    });
  }, [projects, searchQuery]);

  const sectionTriggerLabel =
    selectedSections.length === REPORT_SECTIONS.length
      ? 'All 14 Sections Selected'
      : selectedSections.length === 0
      ? 'Select sections...'
      : `${selectedSections.length} selected (${selectedSections.join(', ')})`;

  const canSubmitRemarks =
    selectedSections.length > 0 &&
    (perSectionMode
      ? selectedSections.some((sec) => String(perSectionNotes[sec] || '').trim().length > 0)
      : commentText.trim().length > 0);

  return (
    <div className="min-h-screen w-full bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/80 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Manuscript &amp; Thesis Audit</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              Final Report &amp; Thesis Checker
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {selectedProject
                ? `Inspecting 14-section report for "${getProjName(selectedProject)}".`
                : 'Select a student project to inspect its 14-section thesis report, check citations, and leave section remarks.'}
            </p>
          </div>

          {selectedProject && (
            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-bold border border-slate-700 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Thesis PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedProject(null);
                  setSubmittedRemarksSummary(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>View Another</span>
              </button>
            </div>
          )}
        </header>

        {/* Step 1: Project Selector */}
        {!selectedProject ? (
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Select Project Report to Check
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Choose a submission below to open its 14-section report and compliance verifier.
                </p>
              </div>

              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search project, domain, student..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>
            </div>

            {loadingProjects ? (
              <div className="p-10 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
                Loading project reports...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProjects.map((proj, idx) => {
                  const pName = getProjName(proj, idx);
                  const pDomain = getProjDomain(proj);
                  const hasSavedThesis = Boolean(String(proj.full_thesis_report || '').trim());

                  return (
                    <div
                      key={`${pName}-${idx}`}
                      className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/60 flex flex-col justify-between gap-4 shadow-2xs"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 truncate">
                            {pDomain}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md shrink-0 ${
                              hasSavedThesis
                                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300'
                                : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {hasSavedThesis ? 'Draft Ready' : 'Auto-Compile'}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                          {pName}
                        </h3>

                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <User className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{proj.user_email || 'student@portal.edu'}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenProjectReport(proj)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Inspect 14-Section Report</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* Step 2: Manuscript Reader + Contained AI Audit + Multi-Section Remarks */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: 14-Section Manuscript Viewer */}
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    14-Section Thesis Manuscript
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Submitter: {selectedProject.user_email || 'student@portal.edu'}
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {manuscript ? `${manuscript.split(/\s+/).filter(Boolean).length} words` : ''}
                </span>
              </div>

              {loadingReport ? (
                <div className="py-16 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Compiling 14-section report for review...
                </div>
              ) : (
                <div className="max-h-[680px] overflow-y-auto pr-2 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                  {manuscript}
                </div>
              )}
            </div>

            {/* Right: Contained AI Compliance Audit & Revision Remarks */}
            <div className="lg:col-span-5 space-y-6">
              {/* AI Report Compliance Verifier */}
              <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      AI Report &amp; Citation Audit
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Checks structure, novelty, references, and compliance score
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={verifying || loadingReport || !manuscript}
                    onClick={handleRunVerification}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{verifying ? 'Auditing...' : 'Run Audit'}</span>
                  </button>
                </div>

                {verificationResult ? (
                  <div className="max-h-72 overflow-y-auto p-4 rounded-2xl bg-indigo-50/70 dark:bg-slate-800/80 border border-indigo-200/80 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed pr-3">
                    {verificationResult}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click <strong>Run Audit</strong> to evaluate all 14 sections and get a compliance score out of 100.
                  </p>
                )}
              </section>

              {/* Leave Section Revision Remark / Post-Submit Confirmation */}
              <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Leave Section Revision Remark
                  </h3>
                </div>

                {submittedRemarksSummary ? (
                  <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800 p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          Remarks Submitted
                        </span>
                        <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Saved {submittedRemarksSummary.count} section remark(s) for{' '}
                          {submittedRemarksSummary.projectName}
                        </h4>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 pt-1">
                          {submittedRemarksSummary.entries.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                            >
                              <span className="font-extrabold text-amber-700 dark:text-amber-400 block">
                                {item.section}
                              </span>
                              <span className="text-slate-700 dark:text-slate-200">
                                {item.comment}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setSubmittedRemarksSummary(null)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Add Another Remark</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProject(null);
                          setSubmittedRemarksSummary(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
                      >
                        <span>View Another Project</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {errorBanner && (
                      <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-bold">
                        {errorBanner}
                      </div>
                    )}

                    <form onSubmit={handleSaveComment} className="space-y-3">
                      <div ref={sectionDropdownRef} className="relative">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                            Report Sections (Select One or Multiple)
                          </label>
                          <button
                            type="button"
                            onClick={handleSelectAllSections}
                            className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {selectedSections.length === REPORT_SECTIONS.length
                              ? 'Clear All'
                              : 'Select All 14'}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSectionMenuOpen((prev) => !prev)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 hover:bg-slate-100/70 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <span className="truncate">{sectionTriggerLabel}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                              sectionMenuOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {sectionMenuOpen && (
                          <div className="mt-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg max-h-56 overflow-y-auto py-1 z-20">
                            {REPORT_SECTIONS.map((sec) => {
                              const isChecked = selectedSections.includes(sec);
                              return (
                                <button
                                  key={sec}
                                  type="button"
                                  onClick={() => toggleSection(sec)}
                                  className={`w-full px-3.5 py-2 text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                    isChecked
                                      ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-bold'
                                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <span className="truncate">{sec}</span>
                                  <span
                                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                      isChecked
                                        ? 'bg-blue-600 border-blue-600 text-white'
                                        : 'border-slate-300 dark:border-slate-600'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-3 h-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {perSectionMode
                            ? 'Separate note per selected section'
                            : 'One combined note for all selected sections'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPerSectionMode((prev) => !prev)}
                          className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {perSectionMode ? 'Use Single Combined Note' : 'Write Per Section'}
                        </button>
                      </div>

                      {perSectionMode ? (
                        <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1">
                          {selectedSections.map((sec) => (
                            <div key={sec}>
                              <label className="block text-[11px] font-extrabold text-slate-600 dark:text-slate-300 mb-1">
                                {sec}
                              </label>
                              <textarea
                                rows={2}
                                value={perSectionNotes[sec] || ''}
                                onChange={(e) =>
                                  setPerSectionNotes((prev) => ({
                                    ...prev,
                                    [sec]: e.target.value
                                  }))
                                }
                                placeholder={`Changes for ${sec}...`}
                                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                            Correction / Formatting Note
                          </label>
                          <textarea
                            rows={3}
                            required
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Specify changes for the selected sections (e.g., Abstract, References, or all 14)..."
                            className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
                          />
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={savingComment || !canSubmitRemarks}
                        className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        <span>
                          {savingComment ? 'Saving Remarks...' : 'Post Revision Comment'}
                        </span>
                      </button>
                    </form>
                  </>
                )}

                {/* Saved Comments List */}
                {Array.isArray(selectedProject?.thesis_comments) &&
                  selectedProject.thesis_comments.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-48 overflow-y-auto">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        Recorded Report Remarks ({selectedProject.thesis_comments.length})
                      </span>
                      {selectedProject.thesis_comments.map((c, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-amber-700 dark:text-amber-400">
                              {c.section}
                            </span>
                            <span className="text-[10px] text-slate-400">{c.created_at}</span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300">{c.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}