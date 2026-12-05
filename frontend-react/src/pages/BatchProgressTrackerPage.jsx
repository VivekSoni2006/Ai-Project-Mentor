import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  RefreshCw,
  Search,
  Clock,
  FolderGit2,
  TrendingUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const PHASE_FILTERS = [
  'All',
  'UI Design',
  'Backend APIs',
  'Model Integration',
  'Testing',
  'Thesis Documentation'
];

function getProjectTitle(proj, idx = 0) {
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

function getSubmitterEmail(proj) {
  return String(proj?.user_email || proj?.student_email || 'student@portal.edu').trim();
}

function getCurrentPhase(proj) {
  return String(proj?.progress?.current_phase || proj?.current_phase || 'Kickoff').trim();
}

function getCompletionPercent(proj) {
  const raw = proj?.progress?.completion_percentage ?? proj?.completion_percentage ?? 0;
  const num = Number(raw);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function getLastUpdatedLabel(proj) {
  const label = String(proj?.progress?.last_updated || proj?.last_updated || '').trim();
  if (!label || label.toLowerCase() === 'today') {
    return 'Pending initial update';
  }
  return label;
}

function getProgressNotes(proj) {
  return String(proj?.progress?.notes || proj?.notes || '').trim();
}

export default function BatchProgressTrackerPage() {
  const [projects, setProjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPhase, setSelectedPhase] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedRowKey, setExpandedRowKey] = useState('');

  const fetchProgressData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/faculty/blueprints`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setProjects(data);
        }
      }
    } catch {
      // keep existing list on transient network error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProgressData(false);
  }, [fetchProgressData]);

  const { totalEnrolled, avgProgress, vivaReadyCount } = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    const total = list.length;
    if (total === 0) {
      return { totalEnrolled: 0, avgProgress: 0, vivaReadyCount: 0 };
    }

    let sum = 0;
    let ready = 0;
    for (const p of list) {
      const pct = getCompletionPercent(p);
      sum += pct;
      if (pct >= 80) ready += 1;
    }

    return {
      totalEnrolled: total,
      avgProgress: Math.round(sum / total),
      vivaReadyCount: ready
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((proj, idx) => {
      const title = getProjectTitle(proj, idx).toLowerCase();
      const domain = getProjectDomain(proj).toLowerCase();
      const email = getSubmitterEmail(proj).toLowerCase();
      const phase = getCurrentPhase(proj).toLowerCase();

      const matchesSearch =
        !q || title.includes(q) || domain.includes(q) || email.includes(q);
      const matchesPhase =
        selectedPhase === 'All' || phase.includes(selectedPhase.toLowerCase());

      return matchesSearch && matchesPhase;
    });
  }, [projects, searchQuery, selectedPhase]);

  return (
    <div className="min-h-screen w-full bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/80 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
              <Activity className="w-3.5 h-3.5" />
              <span>Cohort Monitoring</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              Student Progress Tracker
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Monitor real-time student sprint progress, phase transitions, and milestone completion.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchProgressData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer self-start sm:self-auto shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Live Updates'}</span>
          </button>
        </header>

        {/* 3 Summary Stat Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Enrolled Projects
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {totalEnrolled}
              </div>
              <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1">
                Active student groups
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <FolderGit2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Average Milestone Progress
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {avgProgress}%
              </div>
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                Cohort completion average
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Viva-Ready Projects
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
                {vivaReadyCount}
              </div>
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-1">
                &ge; 80% milestone complete
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200/70 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Search & Phase Filters */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search project or student email..."
              className="w-full pl-10 pr-9 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PHASE_FILTERS.map((phase) => {
              const active = selectedPhase === phase;
              return (
                <button
                  key={phase}
                  type="button"
                  onClick={() => setSelectedPhase(phase)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {phase}
                </button>
              );
            })}
          </div>
        </section>

        {/* Progress Table */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
              Loading student sprint progress...
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-12 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
              No projects match your current search or phase filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-5">Project Name</th>
                    <th className="py-3.5 px-5">Submitter</th>
                    <th className="py-3.5 px-5">Current Phase</th>
                    <th className="py-3.5 px-5 w-56">Live Progress Bar</th>
                    <th className="py-3.5 px-5">Last Updated</th>
                    <th className="py-3.5 px-4 text-right">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredProjects.map((proj, idx) => {
                    const title = getProjectTitle(proj, idx);
                    const domain = getProjectDomain(proj);
                    const email = getSubmitterEmail(proj);
                    const phase = getCurrentPhase(proj);
                    const pct = getCompletionPercent(proj);
                    const updated = getLastUpdatedLabel(proj);
                    const notes = getProgressNotes(proj);
                    const rowKey = `${title}::${email}::${idx}`;
                    const isExpanded = expandedRowKey === rowKey;

                    return (
                      <React.Fragment key={rowKey}>
                        <tr
                          onClick={() => setExpandedRowKey(isExpanded ? '' : rowKey)}
                          className="hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                        >
                          <td className="py-4 px-5 align-middle">
                            <div className="font-extrabold text-slate-900 dark:text-white">
                              {title}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {domain}
                            </div>
                          </td>

                          <td className="py-4 px-5 align-middle text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                            {email}
                          </td>

                          <td className="py-4 px-5 align-middle">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                              <span>{phase}</span>
                            </span>
                          </td>

                          <td className="py-4 px-5 align-middle">
                            <div className="flex items-center justify-between text-xs font-bold mb-1.5 tabular-nums">
                              <span className="text-slate-700 dark:text-slate-200">{pct}% Complete</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>

                          <td className="py-4 px-5 align-middle">
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>{updated}</span>
                            </div>
                          </td>

                          <td className="py-4 px-4 align-middle text-right">
                            <button
                              type="button"
                              aria-label={isExpanded ? 'Collapse notes' : 'Expand notes'}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-slate-50/70 dark:bg-slate-800/30">
                            <td colSpan={6} className="px-6 py-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                              <span className="font-extrabold uppercase tracking-wider text-[11px] text-slate-400 dark:text-slate-500 block mb-1">
                                Latest Progress Notes
                              </span>
                              {notes || 'No progress notes logged yet for this project.'}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}