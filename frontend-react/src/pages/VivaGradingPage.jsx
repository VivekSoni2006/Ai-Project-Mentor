import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Search,
  Plus,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Save,
  User,
  FolderGit2,
  X,
  Trash2
} from 'lucide-react';

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
const LOCAL_PROJECTS_KEY = 'faculty_viva_custom_projects_v1';

const INITIAL_DIMENSIONS = [
  {
    id: 'arch',
    title: '1. System Architecture & Modularity',
    subtitle: 'Separation of concerns, clean interfaces, scalability',
    max: 10,
    defaultValue: 8
  },
  {
    id: 'code',
    title: '2. Code Implementation & Execution',
    subtitle: 'Working prototype, error handling, security, code cleanliness',
    max: 20,
    defaultValue: 14
  },
  {
    id: 'pres',
    title: '3. Presentation & Slide Clarity',
    subtitle: 'Problem articulation, visual diagrams, time management',
    max: 10,
    defaultValue: 7
  },
  {
    id: 'viva',
    title: '4. Viva Defense & Technical Q&A',
    subtitle: 'Design trade-offs, debugging rationale, depth of understanding',
    max: 10,
    defaultValue: 7
  }
];

function getStoredUser() {
  try {
    return (
      JSON.parse(localStorage.getItem('user') || 'null') ||
      JSON.parse(localStorage.getItem('currentUser') || 'null') ||
      {}
    );
  } catch {
    return {};
  }
}

function getProjectName(proj, idx = 0) {
  return (
    proj?.project_details?.name ||
    proj?.name ||
    proj?.title ||
    `Project ${idx + 1}`
  );
}

function getProjectDomain(proj) {
  return proj?.project_details?.domain || proj?.domain || 'Computer Engineering';
}

function getStudentEmail(proj) {
  return String(proj?.user_email || proj?.student_email || 'student@portal.edu').trim();
}

function getProjKey(proj, idx = 0) {
  return `${getProjectName(proj, idx).trim().toLowerCase()}::${getStudentEmail(proj).toLowerCase()}`;
}

function readCustomProjects() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_PROJECTS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeCustomProjects(list) {
  try {
    localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

function computeVerdictFromScore(score, maxTotal = 50) {
  const safeMax = Math.max(1, Number(maxTotal) || 50);
  const ratio = score / safeMax;
  if (ratio >= 0.8) return 'Excellent';
  if (ratio >= 0.5) return 'Satisfactory';
  return 'Re-examination';
}

export default function VivaGradingPage({ user: propUser }) {
  const activeUser = propUser?.email || propUser?.username ? propUser : getStoredUser();
  const facultyEmail = String(activeUser?.email || 'faculty@portal.edu').trim().toLowerCase();

  const [projects, setProjects] = useState([]);
  const [vivaScores, setVivaScores] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [hasChosenProject, setHasChosenProject] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Add Missing Project Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDomain, setNewProjectDomain] = useState('Computer Engineering');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [addError, setAddError] = useState('');

  // Dynamic Dimensions & Scores
  const [dimensions, setDimensions] = useState(INITIAL_DIMENSIONS);
  const [scoresByDimId, setScoresByDimId] = useState(() => {
    const initial = {};
    INITIAL_DIMENSIONS.forEach((d) => {
      initial[d.id] = d.defaultValue;
    });
    return initial;
  });

  // Add New Dimension Form State
  const [showAddDimForm, setShowAddDimForm] = useState(false);
  const [newDimTitle, setNewDimTitle] = useState('');
  const [newDimSubtitle, setNewDimSubtitle] = useState('');
  const [newDimMax, setNewDimMax] = useState(10);

  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const totalMaxScore = useMemo(
    () => dimensions.reduce((sum, d) => sum + Math.max(1, Number(d.max) || 0), 0),
    [dimensions]
  );

  const totalScore = useMemo(
    () =>
      dimensions.reduce((sum, d) => {
        const clamped = Math.max(0, Math.min(Number(d.max) || 0, Number(scoresByDimId[d.id] ?? 0)));
        return sum + clamped;
      }, 0),
    [dimensions, scoresByDimId]
  );

  const scorePercent = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;
  const verdict = useMemo(
    () => computeVerdictFromScore(totalScore, totalMaxScore),
    [totalScore, totalMaxScore]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    const customList = readCustomProjects();

    try {
      const [bpRes, scoresRes] = await Promise.all([
        fetch(`${API_BASE}/api/faculty/blueprints`).catch(() => null),
        fetch(`${API_BASE}/api/faculty/viva-scores`).catch(() => null)
      ]);

      let apiProjects = [];
      if (bpRes && bpRes.ok) {
        const bpData = await bpRes.json();
        if (Array.isArray(bpData)) apiProjects = bpData;
      }

      let apiScores = [];
      if (scoresRes && scoresRes.ok) {
        const scData = await scoresRes.json();
        if (Array.isArray(scData)) apiScores = scData;
      }

      const seen = new Set();
      const merged = [];
      for (const item of [...customList, ...apiProjects]) {
        const key = getProjKey(item);
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }

      setProjects(merged);
      setVivaScores(apiScores);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const applySavedScoreForProject = useCallback(
    (proj, scoresList = vivaScores) => {
      const pName = getProjectName(proj).toLowerCase();
      const sEmail = getStudentEmail(proj).toLowerCase();
      const existing = scoresList.find(
        (sc) =>
          String(sc.project_name || '').trim().toLowerCase() === pName &&
          (!sEmail || String(sc.student_email || '').trim().toLowerCase() === sEmail)
      );

      if (existing) {
        const mapped = {};
        for (const d of INITIAL_DIMENSIONS) {
          if (d.id === 'arch' && existing.architecture_score !== undefined) {
            mapped[d.id] = Number(existing.architecture_score);
          } else if (d.id === 'code' && existing.code_execution_score !== undefined) {
            mapped[d.id] = Number(existing.code_execution_score);
          } else if (d.id === 'pres' && existing.presentation_score !== undefined) {
            mapped[d.id] = Number(existing.presentation_score);
          } else if (d.id === 'viva' && existing.viva_qa_score !== undefined) {
            mapped[d.id] = Number(existing.viva_qa_score);
          } else {
            mapped[d.id] = d.defaultValue;
          }
        }
        setDimensions(INITIAL_DIMENSIONS);
        setScoresByDimId(mapped);
        setRemarks(existing.examiner_remarks || '');
      } else {
        const defaults = {};
        INITIAL_DIMENSIONS.forEach((d) => {
          defaults[d.id] = d.defaultValue;
        });
        setDimensions(INITIAL_DIMENSIONS);
        setScoresByDimId(defaults);
        setRemarks('');
      }
    },
    [vivaScores]
  );

  const handleOpenProjectRubric = (proj) => {
    setSelectedProject(proj);
    setHasChosenProject(true);
    setStatusMessage('');
    setShowAddDimForm(false);
    applySavedScoreForProject(proj);
  };

  const handleBackToSelector = () => {
    setHasChosenProject(false);
    setStatusMessage('');
  };

  const handleDimensionScoreChange = (dimId, value, max) => {
    const clamped = Math.max(0, Math.min(Number(max) || 0, Number(value) || 0));
    setScoresByDimId((prev) => ({
      ...prev,
      [dimId]: clamped
    }));
  };

  const handleAddDimension = (e) => {
    e.preventDefault();
    const cleanTitle = newDimTitle.trim();
    const maxPts = Math.max(1, Math.min(100, Number(newDimMax) || 10));
    if (!cleanTitle) return;

    const nextIndex = dimensions.length + 1;
    const formattedTitle = /^\d+\./.test(cleanTitle)
      ? cleanTitle
      : `${nextIndex}. ${cleanTitle}`;
    const newId = `custom_${Date.now()}`;
    const defaultVal = Math.floor(maxPts * 0.7);

    setDimensions((prev) => [
      ...prev,
      {
        id: newId,
        title: formattedTitle,
        subtitle:
          newDimSubtitle.trim() || 'Custom rubric criterion evaluated during viva defense',
        max: maxPts,
        defaultValue: defaultVal
      }
    ]);
    setScoresByDimId((prev) => ({
      ...prev,
      [newId]: defaultVal
    }));

    setNewDimTitle('');
    setNewDimSubtitle('');
    setNewDimMax(10);
    setShowAddDimForm(false);
  };

  const handleRemoveDimension = (dimId) => {
    if (dimensions.length <= 1) return;
    setDimensions((prev) => prev.filter((d) => d.id !== dimId));
    setScoresByDimId((prev) => {
      const copy = { ...prev };
      delete copy[dimId];
      return copy;
    });
  };

  const handleAddMissingProject = (e) => {
    e.preventDefault();
    setAddError('');

    const cleanName = newProjectName.trim();
    const cleanDomain = newProjectDomain.trim() || 'Computer Engineering';
    const cleanEmail = newStudentEmail.trim().toLowerCase() || 'student@portal.edu';

    if (!cleanName) {
      setAddError('Please enter a project name.');
      return;
    }

    const newProj = {
      name: cleanName,
      user_email: cleanEmail,
      project_details: {
        name: cleanName,
        domain: cleanDomain
      }
    };

    const updatedCustom = [newProj, ...readCustomProjects()];
    writeCustomProjects(updatedCustom);

    setProjects((prev) => {
      const exists = prev.some((item) => getProjKey(item) === getProjKey(newProj));
      return exists ? prev : [newProj, ...prev];
    });

    setNewProjectName('');
    setNewStudentEmail('');
    setShowAddModal(false);
    handleOpenProjectRubric(newProj);
  };

  const handleSubmitGrade = async () => {
    if (!selectedProject) return;
    setSubmitting(true);
    setStatusMessage('');

    const projectName = getProjectName(selectedProject);
    const studentEmail = getStudentEmail(selectedProject);

    const payload = {
      project_name: projectName,
      student_email: studentEmail,
      faculty_email: facultyEmail,
      architecture_score: Number(scoresByDimId.arch ?? 0),
      code_execution_score: Number(scoresByDimId.code ?? 0),
      presentation_score: Number(scoresByDimId.pres ?? 0),
      viva_qa_score: Number(scoresByDimId.viva ?? 0),
      total_score: totalScore,
      verdict,
      examiner_remarks: remarks.trim()
    };

    try {
      const res = await fetch(`${API_BASE}/api/faculty/viva-grading`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setVivaScores((prev) => {
          const filtered = prev.filter(
            (sc) =>
              !(
                String(sc.project_name || '').trim().toLowerCase() === projectName.toLowerCase() &&
                String(sc.student_email || '').trim().toLowerCase() === studentEmail.toLowerCase()
              )
          );
          return [payload, ...filtered];
        });
        setStatusMessage(
          `Saved ${totalScore} / ${totalMaxScore} (${verdict}) for "${projectName}".`
        );
      } else {
        setStatusMessage('Could not save viva grade. Please check backend connection.');
      }
    } catch {
      setStatusMessage('Network error while saving viva grade.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((proj, idx) => {
      const name = getProjectName(proj, idx).toLowerCase();
      const domain = getProjectDomain(proj).toLowerCase();
      const email = getStudentEmail(proj).toLowerCase();
      return name.includes(q) || domain.includes(q) || email.includes(q);
    });
  }, [projects, searchQuery]);

  const verdictScale = useMemo(() => {
    const honorsMin = Math.ceil(totalMaxScore * 0.8);
    const passMin = Math.ceil(totalMaxScore * 0.5);
    return [
      {
        label: 'Excellent',
        hint: `${honorsMin}–${totalMaxScore} pts • Honors defense (≥ 80%)`
      },
      {
        label: 'Satisfactory',
        hint: `${passMin}–${Math.max(passMin, honorsMin - 1)} pts • Standard pass (50–79%)`
      },
      {
        label: 'Re-examination',
        hint: `< ${passMin} pts • Major rework needed (< 50%)`
      }
    ];
  }, [totalMaxScore]);

  return (
    <div className="min-h-screen w-full bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full max-w-6xl mx-auto px-6 lg:px-10 py-8 space-y-7">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-extrabold uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              <span>Viva &amp; Defense Rubric</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              Viva &amp; Presentation Grading
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {hasChosenProject && selectedProject
                ? `Evaluating "${getProjectName(selectedProject)}" on the ${totalMaxScore}-point examination rubric.`
                : 'Select a project first—or add a project if it is not listed yet—to open the grading rubric.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                setAddError('');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Project</span>
            </button>

            {hasChosenProject && (
              <button
                type="button"
                onClick={handleBackToSelector}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Change Project</span>
              </button>
            )}
          </div>
        </header>

        {/* Step 1: Project Selection View */}
        {!hasChosenProject || !selectedProject ? (
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Select Project for Viva Rubric
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Pick a project below to load its rubric, or add a new project if it is missing.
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

            {loading ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
                Loading projects...
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-10 text-center space-y-3">
                <FolderGit2 className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  No matching project found.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  If the project is not listed yet, add it manually to open its viva rubric.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setNewProjectName(searchQuery.trim());
                    setAddError('');
                    setShowAddModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Project</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProjects.map((proj, idx) => {
                  const pName = getProjectName(proj, idx);
                  const pDomain = getProjectDomain(proj);
                  const pEmail = getStudentEmail(proj);
                  const existingGrade = vivaScores.find(
                    (sc) =>
                      String(sc.project_name || '').trim().toLowerCase() === pName.toLowerCase()
                  );

                  return (
                    <div
                      key={`${getProjKey(proj, idx)}-${idx}`}
                      className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 transition-all flex flex-col justify-between gap-4 shadow-2xs"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 truncate">
                            {pDomain}
                          </span>
                          {existingGrade && (
                            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0 tabular-nums">
                              {existingGrade.total_score}/50
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                          {pName}
                        </h3>

                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                          <User className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{pEmail}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenProjectRubric(proj)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer"
                      >
                        <span>Select &amp; Open Rubric</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* Step 2: Rubric View for Selected Project */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              {/* Selected Project Banner */}
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800">
                    {getProjectDomain(selectedProject)}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-2 truncate">
                    {getProjectName(selectedProject)}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    Candidate: {getStudentEmail(selectedProject)}
                  </p>
                </div>
              </div>

              {/* Assessment Dimensions */}
              <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xs space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Assessment Dimensions ({totalMaxScore} Points Total)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Adjust each dimension slider to compute the score and update the committee verdict automatically.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddDimForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/70 hover:bg-blue-100 dark:hover:bg-blue-900/70 text-blue-700 dark:text-blue-300 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddDimForm ? 'Close Dimension Form' : 'Add Dimension'}</span>
                  </button>
                </div>

                {showAddDimForm && (
                  <form
                    onSubmit={handleAddDimension}
                    className="p-4 rounded-2xl border border-blue-200/80 dark:border-blue-800/80 bg-blue-50/40 dark:bg-blue-950/30 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                          Dimension Title
                        </label>
                        <input
                          type="text"
                          required
                          value={newDimTitle}
                          onChange={(e) => setNewDimTitle(e.target.value)}
                          placeholder="e.g. Documentation & Thesis Quality"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                          Criteria Notes
                        </label>
                        <input
                          type="text"
                          value={newDimSubtitle}
                          onChange={(e) => setNewDimSubtitle(e.target.value)}
                          placeholder="Clarity, formatting, citations"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                          Max Pts
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          required
                          value={newDimMax}
                          onChange={(e) => setNewDimMax(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddDimForm(false)}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Add Criterion
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-6">
                  {dimensions.map((dim) => {
                    const currentVal = Math.max(
                      0,
                      Math.min(dim.max, Number(scoresByDimId[dim.id] ?? 0))
                    );
                    const isCustom = String(dim.id).startsWith('custom_');

                    return (
                      <div
                        key={dim.id}
                        className="pb-5 border-b last:border-b-0 last:pb-0 border-slate-100 dark:border-slate-800 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                              {dim.title}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {dim.subtitle}
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="text-sm sm:text-base font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                              {currentVal} / {dim.max}
                            </span>
                            {isCustom && dimensions.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveDimension(dim.id)}
                                aria-label={`Remove ${dim.title}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <input
                          type="range"
                          min={0}
                          max={dim.max}
                          step={1}
                          value={currentVal}
                          onChange={(e) =>
                            handleDimensionScoreChange(dim.id, e.target.value, dim.max)
                          }
                          className="w-full accent-blue-600 cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    Examiner Remarks
                  </label>
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Add viva feedback, technical observations, or follow-up notes..."
                    className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
                  />
                </div>
              </section>
            </div>

            {/* Right Score & Automatic Committee Verdict Summary */}
            <aside className="lg:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xs space-y-6">
              <div className="text-center pb-5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Evaluated Score
                </span>
                <div className="text-4xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                  {totalScore}{' '}
                  <span className="text-xl font-bold text-slate-400 dark:text-slate-500">
                    / {totalMaxScore}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
                  {scorePercent}% Overall Score
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Committee Verdict
                  </span>
                  <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                    Auto-calculated
                  </span>
                </div>

                <div className="space-y-2.5">
                  {verdictScale.map((item) => {
                    const isCurrent = verdict === item.label;
                    return (
                      <div
                        key={item.label}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`w-full p-3.5 rounded-2xl border text-left transition-all ${
                          isCurrent
                            ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/60 ring-2 ring-blue-500/20'
                            : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {item.label}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-600 text-white">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {item.hint}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {statusMessage && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitGrade}
                className="w-full py-3.5 px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{submitting ? 'Submitting Grade...' : 'Submit Viva Grade'}</span>
              </button>
            </aside>
          </div>
        )}

        {/* Add Missing Project Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Viva Rubric Setup
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                    Add Missing Project
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {addError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">
                  {addError}
                </div>
              )}

              <form onSubmit={handleAddMissingProject} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Project Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="e.g. Smart Queue Predictor"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Domain
                  </label>
                  <input
                    type="text"
                    value={newProjectDomain}
                    onChange={(e) => setNewProjectDomain(e.target.value)}
                    placeholder="Computer Engineering"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Student Email
                  </label>
                  <input
                    type="email"
                    value={newStudentEmail}
                    onChange={(e) => setNewStudentEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Add &amp; Open Rubric
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}