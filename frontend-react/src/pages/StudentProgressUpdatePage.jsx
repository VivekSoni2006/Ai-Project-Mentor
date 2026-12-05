import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Save,
  FolderGit2,
  Layers,
  Search,
  X
} from 'lucide-react';

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const PHASES = [
  {
    id: 'UI Design',
    title: 'UI Design',
    desc: 'Wireframing, mockups, and client frontend design'
  },
  {
    id: 'Backend APIs',
    title: 'Backend APIs',
    desc: 'Database setup, endpoints, authentication, and core logic'
  },
  {
    id: 'Model Integration',
    title: 'Model Integration',
    desc: 'ML models, AI pipelines, algorithmic reasoning'
  },
  {
    id: 'Testing',
    title: 'Testing',
    desc: 'Unit testing, user flows, validation, and bug fixes'
  },
  {
    id: 'Thesis Documentation',
    title: 'Thesis Documentation',
    desc: '14-section report, thesis formatting, slide preparation'
  }
];

const MILESTONES = [
  { value: 0, label: '0% (Kickoff)' },
  { value: 25, label: '25% (Architecture)' },
  { value: 50, label: '50% (Core Features)' },
  { value: 75, label: '75% (Testing & QA)' },
  { value: 100, label: '100% (Viva Ready)' }
];

function getStoredUser() {
  try {
    return (
      JSON.parse(localStorage.getItem('user') || 'null') ||
      JSON.parse(localStorage.getItem('currentUser') || 'null') ||
      JSON.parse(localStorage.getItem('studentUser') || 'null') ||
      {}
    );
  } catch {
    return {};
  }
}

function getProjectTitle(proj, idx = 0) {
  return proj?.project_details?.name || proj?.title || proj?.name || `Project ${idx + 1}`;
}

function getProjectDomain(proj) {
  return (
    proj?.project_details?.domain ||
    proj?.domain ||
    'COMPUTER ENGINEERING'
  ).toUpperCase();
}

function getProjectCompletionValue(proj) {
  const pct = Number(proj?.progress?.completion_percentage ?? proj?.progress ?? proj?.completion ?? 0);
  return Number.isFinite(pct) ? Math.min(100, Math.max(0, Math.round(pct))) : 0;
}

function getProgressStorageKey(projectName) {
  return `student_progress_${encodeURIComponent(String(projectName || '').trim().toLowerCase())}`;
}

function readSavedProgressForProject(proj) {
  if (!proj) return { completion: 0, phase: '', notes: '' };
  const projName = getProjectTitle(proj);
  const storageKey = getProgressStorageKey(projName);

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const fromStorage = JSON.parse(raw);
      if (fromStorage && typeof fromStorage === 'object') {
        const pct = Number(fromStorage.completion_percentage ?? fromStorage.completion);
        return {
          completion: Number.isNaN(pct) ? 0 : pct,
          phase: String(fromStorage.current_phase ?? fromStorage.phase ?? ''),
          notes: String(fromStorage.notes ?? '')
        };
      }
    }
  } catch {
    // ignore
  }

  const embedded = proj?.progress;
  if (embedded && typeof embedded === 'object') {
    const pct = Number(embedded.completion_percentage ?? embedded.completion);
    if (!Number.isNaN(pct) && pct > 0) {
      return {
        completion: pct,
        phase: String(embedded.current_phase ?? embedded.phase ?? ''),
        notes: String(embedded.notes ?? '')
      };
    }
  }

  return { completion: 0, phase: '', notes: '' };
}

function mergeLocalProgressIntoList(list = []) {
  return list.map((proj) => {
    const saved = readSavedProgressForProject(proj);
    if (saved.completion > 0 || saved.phase) {
      return {
        ...proj,
        status: saved.completion >= 100 ? 'Completed' : proj.status || 'In Progress',
        progress: {
          ...(typeof proj.progress === 'object' && proj.progress !== null ? proj.progress : {}),
          completion_percentage: saved.completion,
          current_phase: saved.phase,
          notes: saved.notes
        }
      };
    }
    return proj;
  });
}

function readLocalProjects(propProjects) {
  if (Array.isArray(propProjects) && propProjects.length > 0) {
    return mergeLocalProgressIntoList(propProjects);
  }
  try {
    const raw = JSON.parse(localStorage.getItem('studentProjects') || '[]');
    return Array.isArray(raw) ? mergeLocalProgressIntoList(raw) : [];
  } catch {
    return [];
  }
}

export default function StudentProgressUpdatePage({
  user: propUser,
  projects: propProjects = [],
  selectedProject = null,
  onNavigate,
  onTabChange,
  onSelectTab,
  setActiveTab,
  onProjectUpdated
}) {
  const activeUser = propUser?.email ? propUser : getStoredUser();
  const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [hasChosenProject, setHasChosenProject] = useState(Boolean(selectedProject));
  const [searchQuery, setSearchQuery] = useState('');
  const lastLoadedProjectRef = useRef('');

  useEffect(() => {
    const localList = readLocalProjects(propProjects);
    if (localList.length > 0) {
      setProjects(localList);
    }

    const email = activeUser?.email;
    if (!email) return;

    fetch(`${API_BASE}/api/user/history?email=${encodeURIComponent(email)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const merged = mergeLocalProgressIntoList(data);
          setProjects(merged);
          try {
            localStorage.setItem('studentProjects', JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, [propProjects, activeUser?.email]);

  useEffect(() => {
    if (!selectedProject || projects.length === 0) return;
    const targetName = getProjectTitle(selectedProject).toLowerCase();
    if (!targetName) return;

    const foundIdx = projects.findIndex(
      (p, idx) => getProjectTitle(p, idx).toLowerCase() === targetName
    );
    if (foundIdx >= 0) {
      setSelectedIdx(foundIdx);
      setHasChosenProject(true);
    }
  }, [selectedProject, projects]);

  const activeProject = projects[selectedIdx] || projects[0] || selectedProject || null;
  const projectName = getProjectTitle(activeProject, selectedIdx);
  const projectDomain = getProjectDomain(activeProject);

  const [completion, setCompletion] = useState(() =>
    readSavedProgressForProject(activeProject).completion
  );
  const [phase, setPhase] = useState(() =>
    readSavedProgressForProject(activeProject).phase
  );
  const [notes, setNotes] = useState(() =>
    readSavedProgressForProject(activeProject).notes
  );
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  useEffect(() => {
    if (!activeProject) return;
    const key = `${selectedIdx}::${projectName}`;
    if (lastLoadedProjectRef.current === key) return;

    const saved = readSavedProgressForProject(activeProject);
    setCompletion(saved.completion);
    setPhase(saved.phase);
    setNotes(saved.notes);
    setSubmittedRecord(null);
    lastLoadedProjectRef.current = key;
  }, [selectedIdx, projectName, activeProject]);

  const indexedProjects = useMemo(() => {
    return (Array.isArray(projects) ? projects : []).map((proj, idx) => {
      const title = getProjectTitle(proj, idx);
      const domain = getProjectDomain(proj);
      const saved = readSavedProgressForProject(proj);
      const pct = Math.min(
        100,
        Math.max(0, Math.round(saved.completion || getProjectCompletionValue(proj)))
      );
      const currentPhase = saved.phase || proj?.progress?.current_phase || 'Not started';
      return { proj, idx, title, domain, pct, currentPhase };
    });
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return indexedProjects;
    return indexedProjects.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        item.currentPhase.toLowerCase().includes(q)
    );
  }, [indexedProjects, searchQuery]);

  const handleSelectProjectForUpdate = (idx) => {
    lastLoadedProjectRef.current = '';
    setSelectedIdx(idx);
    const chosen = projects[idx];
    const saved = readSavedProgressForProject(chosen);
    setCompletion(saved.completion);
    setPhase(saved.phase);
    setNotes(saved.notes);
    setSubmittedRecord(null);
    setSearchQuery('');
    setHasChosenProject(true);
  };

  const syncUpdatedProject = (updatedPct, updatedPhase, updatedNotes) => {
    try {
      const progressPayload = {
        completion_percentage: updatedPct,
        current_phase: updatedPhase,
        notes: updatedNotes,
        last_updated: 'Just now'
      };

      localStorage.setItem(
        getProgressStorageKey(projectName),
        JSON.stringify(progressPayload)
      );

      const nextList = projects.map((proj, idx) => {
        if (idx !== selectedIdx) return proj;
        return {
          ...proj,
          status: updatedPct >= 100 ? 'Completed' : proj.status || 'In Progress',
          progress: {
            ...(typeof proj.progress === 'object' && proj.progress !== null ? proj.progress : {}),
            ...progressPayload
          }
        };
      });

      setProjects(nextList);
      localStorage.setItem('studentProjects', JSON.stringify(nextList));
      window.dispatchEvent(new Event('projects-updated'));
      if (typeof onProjectUpdated === 'function') {
        onProjectUpdated(nextList);
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!phase) return;
    setSubmitting(true);

    const savedPct = Number(completion);
    const savedPhase = phase;
    const savedNotes = notes.trim();

    syncUpdatedProject(savedPct, savedPhase, savedNotes);

    const email = activeUser?.email || activeProject?.user_email || 'abcd@gmail.com';
    try {
      await fetch(`${API_BASE}/api/student/update-progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: projectName,
          user_email: email,
          completion_percentage: savedPct,
          current_phase: savedPhase,
          notes: savedNotes
        })
      });
    } catch {
      // local state is already persisted
    }

    setSubmittedRecord({
      projectName,
      completion: savedPct,
      phase: savedPhase,
      notes: savedNotes
    });
    setSubmitting(false);
  };

  const handleSubmitAnother = () => {
    const saved = readSavedProgressForProject(activeProject);
    setSubmittedRecord(null);
    setCompletion(saved.completion);
    setPhase(saved.phase);
    setNotes(saved.notes);
  };

  const goTab = (tab) => {
    const navFn = onNavigate || onTabChange || onSelectTab || setActiveTab;
    if (typeof navFn === 'function') {
      navFn(tab);
      return;
    }

    const buttons = Array.from(document.querySelectorAll('aside button, nav button, button'));
    const target = buttons.find((btn) =>
      (btn.textContent || '').trim().toLowerCase().startsWith(tab.toLowerCase())
    );
    if (target) {
      target.click();
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="w-full px-6 lg:px-10 py-7 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
              <Activity className="w-3.5 h-3.5" />
              <span>Milestone Tracking</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              My Progress Update
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Select a project first to log progress updates on phases, completion percentage, and milestones.
            </p>
          </div>

          {hasChosenProject && projects.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSubmittedRecord(null);
                setHasChosenProject(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Select Another Project</span>
            </button>
          )}
        </div>

        {/* Step 1: Select a Project Before Giving Progress Update */}
        {!hasChosenProject ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Select a Project to Give Update
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Search and choose the project you want to update before adjusting completion or phase details.
                </p>
              </div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/80 self-start sm:self-auto">
                {filteredProjects.length} {filteredProjects.length === 1 ? 'PROJECT' : 'PROJECTS'}
              </span>
            </div>

            {/* Search Bar */}
            {projects.length > 0 && (
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects by name, domain, or phase..."
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-10 text-center space-y-3">
                <FolderGit2 className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No saved projects found</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Create a blueprint first to track progress updates.
                </p>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  No projects match &ldquo;{searchQuery.trim()}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline cursor-pointer"
                >
                  Reset search filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProjects.map(({ proj, idx, title, domain, pct, currentPhase }) => (
                  <div
                    key={`${title}-${idx}`}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50/60 dark:bg-slate-800/60 hover:bg-blue-50/30 dark:hover:bg-slate-800 transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/80">
                          <Layers className="w-3 h-3" />
                          <span>{domain}</span>
                        </span>
                        <span className="text-xs font-extrabold text-blue-700 dark:text-blue-400 tabular-nums">
                          {pct}% Complete
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {title}
                      </h3>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Current Phase:{' '}
                        <strong className="text-slate-700 dark:text-slate-200">{currentPhase}</strong>
                      </p>

                      <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectProjectForUpdate(idx)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer"
                    >
                      <span>Update This Project</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Selected Project Banner */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200/90 dark:border-blue-800/80 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <FolderGit2 className="w-5 h-5 stroke-[2.25]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    Selected Project
                  </div>
                  <div className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                    {projectName}
                  </div>
                </div>
              </div>

              <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/80 self-start sm:self-center shrink-0">
                {projectDomain}
              </span>
            </div>

            {/* Post-Submit Confirmation View vs Update Form */}
            {submittedRecord ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 p-7 shadow-2xs space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      Progress Saved
                    </span>
                    <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                      Milestone Progress Updated Successfully
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                      Recorded{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {submittedRecord.completion}%
                      </strong>{' '}
                      completion under{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {submittedRecord.phase}
                      </strong>{' '}
                      for{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {submittedRecord.projectName}
                      </strong>
                      .
                    </p>
                    {submittedRecord.notes && (
                      <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-xl px-4 py-3">
                        {submittedRecord.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSubmitAnother}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Continue Updating ({submittedRecord.completion}%)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setHasChosenProject(false);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Select Another Project</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goTab('dashboard')}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Back to Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Completion Slider Card */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        Overall Completion Percentage
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Starts at 0% for new projects, or continues from your last saved progress—drag the slider or tap a milestone
                      </p>
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                      {completion}%
                    </div>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden pointer-events-none">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-150"
                      style={{ width: `${completion}%` }}
                    />
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={completion}
                    onInput={(e) => setCompletion(Number(e.currentTarget.value))}
                    onChange={(e) => setCompletion(Number(e.target.value))}
                    aria-label="Overall Completion Percentage"
                    className="relative z-10 w-full h-3 accent-blue-600 cursor-pointer"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {MILESTONES.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => setCompletion(m.value)}
                        className={`text-[11px] sm:text-xs font-semibold px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                          completion === m.value
                            ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-bold'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Current Project Phase Selection Cards */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Current Project Phase
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {phase
                        ? `Current phase: ${phase} (click any card to change)`
                        : 'No phase selected yet—click a phase below to choose'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {PHASES.map((item) => {
                      const isSelected = phase === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setPhase(item.id)}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/50 ring-1 ring-blue-600/30'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {item.title}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                              isSelected
                                ? 'border-blue-600 bg-blue-600'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                            }`}
                          >
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Milestone Notes & Key Accomplishments */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Milestone Notes &amp; Key Accomplishments
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Briefly describe recent achievements, blockers resolved, or upcoming viva goals
                    </p>
                  </div>

                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Briefly describe recent achievements, blockers resolved, or upcoming viva goals..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {/* Full-Width Save Button */}
                <button
                  type="submit"
                  disabled={submitting || !phase}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm sm:text-base font-bold shadow-md shadow-blue-600/15 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4 stroke-[2.25]" />
                  <span>
                    {submitting
                      ? 'Saving Progress...'
                      : !phase
                      ? 'Select a Project Phase to Save'
                      : 'Save My Progress'}
                  </span>
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}