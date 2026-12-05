import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Clock,
  CheckCircle2,
  Users,
  Search,
  LogOut,
  ShieldCheck,
  UserPlus,
  UserMinus,
  ArrowRight,
  FolderGit2,
  X
} from 'lucide-react';

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function getStoredUser() {
  try {
    return (
      JSON.parse(localStorage.getItem('user') || 'null') ||
      JSON.parse(localStorage.getItem('currentUser') || 'null') ||
      JSON.parse(localStorage.getItem('facultyUser') || 'null') ||
      {}
    );
  } catch {
    return {};
  }
}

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

function getStudentEmail(proj) {
  return String(proj?.user_email || proj?.student_email || '').trim().toLowerCase();
}

function getApprovalStatus(proj) {
  return String(proj?.approval_status || proj?.status || 'Pending Review').trim();
}

export default function FacultyDashboardPage({
  user: propUser,
  onLogout,
  onNavigateToReview,
  onSelectProjectForReview
}) {
  const activeUser = propUser?.email || propUser?.username ? propUser : getStoredUser();
  const facultyEmail = String(activeUser?.email || '').trim().toLowerCase();
  const facultyName =
    activeUser?.username ||
    activeUser?.name ||
    (facultyEmail ? facultyEmail.split('@')[0] : 'Faculty');
  const facultyRole = String(activeUser?.role || 'FACULTY').toUpperCase();

  const [projects, setProjects] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('mentees'); // 'mentees' | 'roster'
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigningName, setAssigningName] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  const fetchBlueprints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/faculty/blueprints`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setProjects(data);
        }
      }
    } catch {
      // keep current state on network failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlueprints();
  }, [fetchBlueprints]);

  const isAssignedToMe = useCallback(
    (proj) => {
      if (!facultyEmail) return false;
      const guideEmail = String(proj?.assigned_guide?.guide_email || '')
        .trim()
        .toLowerCase();
      return guideEmail === facultyEmail;
    },
    [facultyEmail]
  );

  const handleClaimMentee = async (proj, idx) => {
    const title = getProjectTitle(proj, idx);
    setAssigningName(title);
    setStatusBanner('');

    try {
      const res = await fetch(`${API_BASE}/api/mentor/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: title,
          guide_name: facultyName,
          guide_email: facultyEmail
        })
      });

      if (res.ok) {
        setProjects((prev) =>
          prev.map((item, i) =>
            i === idx
              ? {
                  ...item,
                  assigned_guide: {
                    guide_name: facultyName,
                    guide_email: facultyEmail,
                    status: 'Assigned'
                  }
                }
              : item
          )
        );
        setStatusBanner(`Assigned "${title}" to your mentees list.`);
      }
    } catch {
      setStatusBanner(`Could not assign "${title}". Please check backend connection.`);
    } finally {
      setAssigningName('');
    }
  };

  const handleRemoveMentee = async (proj, idx) => {
    const title = getProjectTitle(proj, idx);
    setAssigningName(title);
    setStatusBanner('');

    setProjects((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              assigned_guide: null
            }
          : item
      )
    );

    try {
      await fetch(`${API_BASE}/api/mentor/unassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: title,
          guide_email: facultyEmail
        })
      });
      setStatusBanner(`Removed "${title}" from My Mentees.`);
    } catch {
      setStatusBanner(`Removed "${title}" locally; could not reach backend.`);
    } finally {
      setAssigningName('');
    }
  };

  const { totalCount, actionRequiredCount, approvedCount, myMenteesList } = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    const total = list.length;
    const approved = list.filter((p) =>
      ['approved', 'completed', 'finalized'].includes(getApprovalStatus(p).toLowerCase())
    ).length;
    const actionRequired = list.filter(
      (p) => !['approved', 'completed', 'finalized', 'rejected'].includes(getApprovalStatus(p).toLowerCase())
    ).length;
    const mentees = list.filter(isAssignedToMe);

    return {
      totalCount: total,
      actionRequiredCount: actionRequired,
      approvedCount: approved,
      myMenteesList: mentees
    };
  }, [projects, isAssignedToMe]);

  const visibleProjects = useMemo(() => {
    const baseList = activeSubTab === 'mentees' ? myMenteesList : projects;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return baseList;

    return baseList.filter((proj, idx) => {
      const title = getProjectTitle(proj, idx).toLowerCase();
      const domain = getProjectDomain(proj).toLowerCase();
      const student = getStudentEmail(proj);
      return title.includes(q) || domain.includes(q) || student.includes(q);
    });
  }, [activeSubTab, myMenteesList, projects, searchQuery]);

  const initials = String(facultyName || 'FM')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="min-h-screen w-full bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full px-6 lg:px-10 py-7 space-y-6">
        {/* Top Header */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200/90 dark:border-slate-800">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/80 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Academic Evaluation Committee</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              Faculty Overview &amp; Review Hub
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Welcome back,{' '}
              <strong className="text-slate-800 dark:text-slate-200">{facultyName}</strong>.
              Supervise assigned mentees and evaluate departmental capstone submissions.
            </p>
          </div>

          {/* Right User Profile & Sign Out */}
          <div className="flex items-center gap-3 shrink-0 self-start lg:self-center">
            <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 flex items-center justify-center font-extrabold text-xs shrink-0">
                {initials || 'FM'}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    {facultyName}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 whitespace-nowrap">
                    {facultyRole}
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {facultyEmail}
                </div>
              </div>
            </div>

            {typeof onLogout === 'function' && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </header>

        {statusBanner && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner('')}
              className="text-xs font-extrabold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 4 KPI Stat Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Total Submissions
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
                {totalCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                All registered blueprints
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-800 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Action Required
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
                {actionRequiredCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Pending scope evaluation
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200/80 dark:border-amber-800/80 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-slate-800 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Approved Scopes
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
                {approvedCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Cleared for execution
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-800 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                My Mentees
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
                {myMenteesList.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Assigned supervision
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Mentees & Roster Panel */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveSubTab('mentees')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeSubTab === 'mentees'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>My Mentees</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                    activeSubTab === 'mentees'
                      ? 'bg-white/20 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {myMenteesList.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('roster')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeSubTab === 'roster'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                <FolderGit2 className="w-4 h-4" />
                <span>Department Roster</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                    activeSubTab === 'roster'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {totalCount}
                </span>
              </button>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, domains, students..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-10 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
              Loading department submissions...
            </div>
          ) : visibleProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-6 py-12 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
                <UserPlus className="w-6 h-6" />
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {activeSubTab === 'mentees'
                  ? 'No Mentees Assigned Yet'
                  : 'No Matching Submissions Found'}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                {activeSubTab === 'mentees'
                  ? 'You are not currently linked as official supervisor on any student project. Switch to the Department Roster tab to claim or assign yourself as guide.'
                  : 'Try clearing or adjusting your search query to view registered student blueprints.'}
              </p>

              {activeSubTab === 'mentees' && totalCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveSubTab('roster')}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Browse Department Roster</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleProjects.map((proj, idx) => {
                const title = getProjectTitle(proj, idx);
                const domain = getProjectDomain(proj);
                const student = getStudentEmail(proj);
                const approval = getApprovalStatus(proj);
                const assigned = isAssignedToMe(proj);

                return (
                  <div
                    key={`${title}-${idx}`}
                    className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/60 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800">
                          {domain}
                        </span>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {approval}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {title}
                      </h3>

                      {student && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          Student: <strong className="text-slate-700 dark:text-slate-200">{student}</strong>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-700/80">
                      {!assigned ? (
                        <button
                          type="button"
                          disabled={assigningName === title}
                          onClick={() => handleClaimMentee(proj, idx)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{assigningName === title ? 'Assigning...' : 'Assign as Guide'}</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Assigned Mentee</span>
                          </span>
                          <button
                            type="button"
                            disabled={assigningName === title}
                            onClick={() => handleRemoveMentee(proj, idx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <UserMinus className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (typeof onSelectProjectForReview === 'function') {
                            onSelectProjectForReview(proj);
                          } else if (typeof onNavigateToReview === 'function') {
                            onNavigateToReview();
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>Evaluate</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}