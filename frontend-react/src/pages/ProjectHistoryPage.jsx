import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  History,
  Folder,
  Search,
  Download,
  Trash2,
  Eye,
  Plus,
  CheckCircle2,
  Clock,
  Layers
} from 'lucide-react';

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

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

function readLocalProjects(propProjects) {
  if (Array.isArray(propProjects) && propProjects.length > 0) {
    return propProjects;
  }
  try {
    const raw = JSON.parse(localStorage.getItem('studentProjects') || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function getProjectName(proj, idx = 0) {
  return (
    proj?.project_details?.name ||
    proj?.name ||
    proj?.title ||
    `Untitled Project ${idx + 1}`
  );
}

function getProjectDomain(proj) {
  return proj?.project_details?.domain || proj?.domain || 'Applied Software Engineering';
}

function getProjectProblem(proj) {
  return (
    proj?.project_details?.problem_statement ||
    proj?.problem_statement ||
    proj?.problem ||
    proj?.summary ||
    ''
  );
}

function getProjectProgress(proj) {
  const val = Number(
    proj?.progress?.completion_percentage ??
      proj?.progress ??
      proj?.completion ??
      0
  );
  return Number.isFinite(val) ? Math.min(100, Math.max(0, val)) : 0;
}

function getApprovalState(proj) {
  const raw = String(
    proj?.approval_status ??
      proj?.review_status ??
      proj?.faculty_status ??
      proj?.status ??
      ''
  )
    .toLowerCase()
    .trim();

  if (['approved', 'accepted', 'verified'].includes(raw)) {
    return 'approved';
  }
  if (['rejected', 'declined', 'needs_revision', 'needs revision'].includes(raw)) {
    return 'rejected';
  }
  return 'in_review';
}

export default function ProjectHistoryPage({
  user: propUser,
  projects: propProjects = [],
  onSelectProject,
  onNavigate,
  onProjectsChange
}) {
  const activeUser = propUser?.email || propUser?.user_email ? propUser : getStoredUser();
  const userEmail = (activeUser?.email || activeUser?.user_email || '').trim().toLowerCase();

  const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [inspectedProject, setInspectedProject] = useState(null);

  const syncProjects = useCallback(async () => {
    const localList = readLocalProjects(propProjects);
    if (localList.length > 0) {
      setProjects(localList);
    }

    if (!userEmail) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/user/history?email=${encodeURIComponent(userEmail)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const merged = data.length > 0 ? data : localList;
          setProjects(merged);
          try {
            localStorage.setItem('studentProjects', JSON.stringify(merged));
          } catch {
            // ignore
          }
          if (typeof onProjectsChange === 'function') {
            onProjectsChange(merged);
          }
        }
      }
    } catch {
      // keep local projects if offline
    } finally {
      setLoading(false);
    }
  }, [propProjects, userEmail, onProjectsChange]);

  useEffect(() => {
    syncProjects();
    window.addEventListener('projects-updated', syncProjects);
    window.addEventListener('storage', syncProjects);
    return () => {
      window.removeEventListener('projects-updated', syncProjects);
      window.removeEventListener('storage', syncProjects);
    };
  }, [syncProjects]);

  const handleDeleteProject = async (proj, idx) => {
    const pName = getProjectName(proj, idx);
    const nextList = projects.filter((_, i) => i !== idx);
    setProjects(nextList);
    try {
      localStorage.setItem('studentProjects', JSON.stringify(nextList));
      window.dispatchEvent(new Event('projects-updated'));
    } catch {
      // ignore
    }
    if (typeof onProjectsChange === 'function') {
      onProjectsChange(nextList);
    }
    if (inspectedProject && getProjectName(inspectedProject, 0) === pName) {
      setInspectedProject(null);
    }

    if (userEmail) {
      try {
        await fetch(
          `${API_BASE}/api/project/${encodeURIComponent(pName)}?email=${encodeURIComponent(userEmail)}`,
          { method: 'DELETE' }
        );
      } catch {
        // ignore network error
      }
    }
  };

  const handleOpenBlueprint = (proj) => {
    if (typeof onSelectProject === 'function') {
      onSelectProject(proj);
    }
    if (typeof onNavigate === 'function') {
      onNavigate('roadmap');
    } else {
      setInspectedProject(proj);
    }
  };

  const handleDownload = (projName, format = 'pdf') => {
    const endpoint =
      format === 'docx'
        ? `${API_BASE}/api/export/docx?project_name=${encodeURIComponent(projName)}`
        : `${API_BASE}/api/export/pdf?project_name=${encodeURIComponent(projName)}`;
    window.open(endpoint, '_blank', 'noopener,noreferrer');
  };

  const filteredList = useMemo(() => {
    return (Array.isArray(projects) ? projects : []).filter((proj, idx) => {
      const name = getProjectName(proj, idx).toLowerCase();
      const domain = getProjectDomain(proj).toLowerCase();
      const problem = getProjectProblem(proj).toLowerCase();
      const q = searchQuery.trim().toLowerCase();

      const matchesSearch =
        !q || name.includes(q) || domain.includes(q) || problem.includes(q);

      if (!matchesSearch) return false;

      const approvalState = getApprovalState(proj);
      if (statusFilter === 'APPROVED') {
        return approvalState === 'approved';
      }
      if (statusFilter === 'PENDING') {
        return approvalState === 'in_review';
      }
      return true;
    });
  }, [projects, searchQuery, statusFilter]);

  return (
    <div className="w-full px-6 lg:px-10 py-7 space-y-6 bg-slate-50/60 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/90">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/70 text-blue-700 text-xs font-extrabold uppercase tracking-wider">
            <History className="w-3.5 h-3.5" />
            <span>Project Archive</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Project History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review and download blueprints for all generated projects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate && onNavigate('create')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Blueprint</span>
        </button>
      </div>

      {/* Search & Status Filter */}
      {projects.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by title, domain, or problem statement..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'ALL', label: `All (${projects.length})` },
              { id: 'PENDING', label: 'In Review' },
              { id: 'APPROVED', label: 'Approved' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Projects List or Empty State */}
      {loading && projects.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-14 text-center text-sm font-medium text-slate-500 shadow-2xs">
          Loading saved project blueprints...
        </div>
      ) : filteredList.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-14 text-center flex flex-col items-center shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <Folder className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">No project history found</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md">
            No projects match the selected filter. Create a blueprint or switch status tabs to view saved items.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredList.map((proj, idx) => {
            const name = getProjectName(proj, idx);
            const domain = getProjectDomain(proj);
            const problem = getProjectProblem(proj);
            const pct = getProjectProgress(proj);
            const approvalState = getApprovalState(proj);
            const status =
              proj?.approval_status ||
              (approvalState === 'approved' ? 'Approved' : 'Pending Review');
            const duration = proj?.project_details?.duration_months || proj?.duration_months || 3;

            return (
              <div
                key={`${name}-${idx}`}
                className="rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 p-6 shadow-2xs transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                      <Layers className="w-3 h-3" />
                      <span>{domain}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                      {approvalState === 'approved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                      )}
                      <span>{status}</span>
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">{name}</h3>

                  {problem && (
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{problem}</p>
                  )}

                  <div className="pt-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                      <span>Timeline: {duration} Months</span>
                      <span>{pct}% Complete</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenBlueprint(proj)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Open Blueprint</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownload(name, 'pdf')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownload(name, 'docx')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>DOCX</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteProject(proj, idx)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
                    aria-label={`Delete ${name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Blueprint Inspector Modal if no router navigation is passed */}
      {inspectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                  {getProjectDomain(inspectedProject)}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                  {getProjectName(inspectedProject, 0)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectedProject(null)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
              {inspectedProject.idea_evaluation && (
                <div>
                  <h4 className="font-extrabold text-slate-900 mb-1">Idea Evaluation</h4>
                  <p>{inspectedProject.idea_evaluation}</p>
                </div>
              )}
              {inspectedProject.scope_definition && (
                <div>
                  <h4 className="font-extrabold text-slate-900 mb-1">Scope Definition</h4>
                  <p>{inspectedProject.scope_definition}</p>
                </div>
              )}
              {inspectedProject.technology_stack && (
                <div>
                  <h4 className="font-extrabold text-slate-900 mb-1">Technology Stack</h4>
                  <p>{inspectedProject.technology_stack}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}