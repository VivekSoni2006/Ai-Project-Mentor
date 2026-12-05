import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  FolderOpen,
  CheckCircle2,
  Clock,
  Compass,
  Bot,
  ArrowRight,
  ChevronDown,
  Folder,
  Bell,
  LogOut,
  Activity,
  Users,
  BookMarked,
  CheckSquare,
  Sparkles,
  Wand2,
  Check,
  History,
  Filter
} from 'lucide-react';
import {
  getNoticeKey,
  getDismissedNoticeKeys,
  isNoticeDismissed,
  dismissNoticeKey,
  subscribeNoticeDismissals
} from '../utils/noticeStorage';

const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000';

const TAB_LABELS = {
  workspace: ['Create New Project', 'New Project', 'Create Project'],
  'student-progress': ['My Progress Update', 'Progress Update', 'Progress'],
  team: ['Team Split', 'Team'],
  references: ['References', 'Literature'],
  readiness: ['Readiness Checklist', 'Readiness'],
  mentor: ['AI Mentor Chat', 'AI Mentor', 'Mentor Chat'],
  thesis: ['Thesis & Export', 'Thesis', 'Export'],
  noticeboard: ['Noticeboard', 'Notices', 'Announcements'],
  explore: ['Explore Projects', 'Explore']
};

const DEFAULT_NOTICES = [
  {
    id: 'notice-viva-1',
    tag: 'Viva Notice',
    title: 'the viva will be help shortly',
    content: 'the viva for the project will be held shortly',
    postedBy: 'pqr',
    time: 'Sep 14, 2026 • 12:04 AM'
  },
  {
    id: 'notice-deadline-1',
    tag: 'Deadline',
    title: 'deadline for submission today',
    content: 'the project should be submitted today',
    postedBy: 'pqr',
    time: 'Recent'
  }
];

function readStoredProjects() {
  try {
    const raw = JSON.parse(localStorage.getItem('studentProjects') || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export default function StudentDashboardContent({
  user = {},
  projects: initialProjects = [],
  notices: initialNotices = DEFAULT_NOTICES,
  onNavigate,
  onTabChange,
  onSelectTab,
  setActiveTab,
  onCreateProject,
  onSelectProject,
  onSignOut
}) {
  const [projects, setProjects] = useState(() =>
    Array.isArray(initialProjects) && initialProjects.length > 0
      ? initialProjects
      : readStoredProjects()
  );
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [noticeFilter, setNoticeFilter] = useState('All');
  const [showNoticeHistory, setShowNoticeHistory] = useState(false);
  const [quickIdea, setQuickIdea] = useState('');
  const [actionHint, setActionHint] = useState('');
  const [dismissedIds, setDismissedIds] = useState(getDismissedNoticeKeys);
  const statusDropdownRef = useRef(null);

  const displayEmail = user?.email || 'abcd@gmail.com';
  const displayName =
    user?.name ||
    user?.username ||
    user?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'abcd');
  const displayRole = (user?.role || 'STUDENT').toUpperCase();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target)) {
        setStatusMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setStatusMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const refreshProjectsFromBackend = useCallback(async () => {
    const emailToFetch = user?.email || '';
    if (!emailToFetch) return;
    try {
      const res = await fetch(
        `${API_BASE}/api/user/history?email=${encodeURIComponent(emailToFetch)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        setProjects(data);
        try {
          localStorage.setItem('studentProjects', JSON.stringify(data));
        } catch {
          // ignore storage errors
        }
      }
    } catch {
      // keep current/local projects if offline
    }
  }, [user?.email]);

  useEffect(() => {
    if (Array.isArray(initialProjects)) {
      if (initialProjects.length > 0) {
        setProjects(initialProjects);
        try {
          localStorage.setItem('studentProjects', JSON.stringify(initialProjects));
        } catch {
          // ignore
        }
      } else {
        const localList = readStoredProjects();
        setProjects(localList.length > 0 ? localList : []);
      }
    }
  }, [initialProjects]);

  useEffect(() => {
    refreshProjectsFromBackend();

    const syncLocal = () => {
      const localList = readStoredProjects();
      if (localList.length > 0) {
        setProjects(localList);
      }
      refreshProjectsFromBackend();
    };

    window.addEventListener('projects-updated', syncLocal);
    window.addEventListener('storage', syncLocal);
    window.addEventListener('focus', refreshProjectsFromBackend);
    return () => {
      window.removeEventListener('projects-updated', syncLocal);
      window.removeEventListener('storage', syncLocal);
      window.removeEventListener('focus', refreshProjectsFromBackend);
    };
  }, [refreshProjectsFromBackend]);

  useEffect(() => {
    setDismissedIds(getDismissedNoticeKeys());
    return subscribeNoticeDismissals(() => {
      setDismissedIds(getDismissedNoticeKeys());
    });
  }, []);

  const handleDismissNotice = (noticeItem) => {
    const next = dismissNoticeKey(noticeItem, noticeItem._idx);
    setDismissedIds(next);
  };

  const handleSignOutClick = () => {
    if (typeof onSignOut === 'function') {
      onSignOut();
      return;
    }

    try {
      ['token', 'authToken', 'user', 'currentUser', 'role', 'studentUser', 'facultyUser'].forEach(
        (key) => {
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        }
      );
      window.dispatchEvent(new Event('user-signed-out'));
      window.location.assign('/');
    } catch {
      window.location.reload();
    }
  };

  const clickSidebarTabFallback = (actionKey) => {
    const candidates = TAB_LABELS[actionKey] || [];
    const buttons = Array.from(document.querySelectorAll('aside button, nav button, button'));
    for (const label of candidates) {
      const target = buttons.find((btn) => {
        const txt = (btn.textContent || '').trim().toLowerCase();
        return txt === label.toLowerCase() || txt.startsWith(label.toLowerCase());
      });
      if (target) {
        target.click();
        return true;
      }
    }
    return false;
  };

  const triggerTab = (actionKey, payload = null) => {
    setActionHint('');

    if (actionKey === 'workspace' && quickIdea.trim()) {
      try {
        localStorage.setItem('pendingProjectIdea', quickIdea.trim());
      } catch {
        // ignore storage errors
      }
    }

    if (actionKey === 'workspace' && typeof onCreateProject === 'function') {
      onCreateProject(payload || (quickIdea.trim() ? { initialIdea: quickIdea.trim() } : null));
    }

    const navFn = onNavigate || onTabChange || onSelectTab || setActiveTab;
    if (typeof navFn === 'function') {
      navFn(actionKey, payload);
      return;
    }

    const clicked = clickSidebarTabFallback(actionKey);
    if (!clicked) {
      const readable = (TAB_LABELS[actionKey] && TAB_LABELS[actionKey][0]) || actionKey;
      setActionHint(`Select "${readable}" from the left navigation menu to open this section.`);
    }
  };

  const handleQuickLaunch = (e) => {
    e.preventDefault();
    const idea = quickIdea.trim();
    triggerTab('workspace', idea ? { initialIdea: idea, title: idea, problem: idea } : null);
  };

  const isProjectCompleted = (p) => {
    const status = String(p.status || '').toLowerCase().trim();
    const approval = String(p.approval_status || '').toLowerCase().trim();
    return ['completed', 'finalized'].includes(status) || ['completed', 'finalized'].includes(approval);
  };

  const isProjectInReview = (p) => {
    const status = String(p.status || '').toLowerCase().trim();
    const approval = String(p.approval_status || '').toLowerCase().trim();
    const reviewTokens = ['in_review', 'in review', 'pending', 'pending review', 'pending_review'];
    return reviewTokens.includes(approval) || reviewTokens.includes(status);
  };

  const { totalCount, completedCount, inReviewCount, inProgressCount } = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    const total = list.length;
    const completed = list.filter(isProjectCompleted).length;
    const inReview = list.filter((p) => !isProjectCompleted(p) && isProjectInReview(p)).length;
    const inProgress = list.filter((p) => !isProjectCompleted(p)).length;

    return {
      totalCount: total,
      completedCount: completed,
      inReviewCount: inReview,
      inProgressCount: inProgress
    };
  }, [projects]);

  const statusFilterOptions = useMemo(
    () => [
      { id: 'ALL', label: 'All Statuses', count: totalCount, dot: 'bg-blue-600' },
      { id: 'in_progress', label: 'In Progress', count: inProgressCount, dot: 'bg-indigo-600' },
      { id: 'in_review', label: 'In Review', count: inReviewCount, dot: 'bg-amber-500' },
      { id: 'completed', label: 'Completed', count: completedCount, dot: 'bg-emerald-600' }
    ],
    [totalCount, inProgressCount, inReviewCount, completedCount]
  );

  const selectedStatusOption =
    statusFilterOptions.find((opt) => opt.id === statusFilter) || statusFilterOptions[0];

  const filteredProjects = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    return list.filter((p) => {
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'completed') return isProjectCompleted(p);
      if (statusFilter === 'in_review') return !isProjectCompleted(p) && isProjectInReview(p);
      if (statusFilter === 'in_progress') return !isProjectCompleted(p);
      return true;
    });
  }, [projects, statusFilter]);

  const normalizedNotices = useMemo(() => {
    const rawList =
      Array.isArray(initialNotices) && initialNotices.length > 0
        ? initialNotices
        : DEFAULT_NOTICES;

    return rawList.map((item, idx) => ({
      ...item,
      _idx: idx,
      _key: getNoticeKey(item, idx),
      _tag: item.tag || 'General',
      _title: item.title || 'Department Notice',
      _content: item.content || '',
      _postedBy: item.postedBy || item.faculty_name || 'Faculty',
      _time: item.time || item.created_at || 'Recent'
    }));
  }, [initialNotices]);

  const activeNotices = useMemo(() => {
    return normalizedNotices
      .filter((item) => !isNoticeDismissed(item, item._idx, dismissedIds))
      .filter((item) =>
        noticeFilter === 'All'
          ? true
          : item._tag.toLowerCase() === noticeFilter.toLowerCase()
      );
  }, [normalizedNotices, dismissedIds, noticeFilter]);

  const historyNotices = useMemo(() => {
    return normalizedNotices.filter((item) => isNoticeDismissed(item, item._idx, dismissedIds));
  }, [normalizedNotices, dismissedIds]);

  const quickActions = [
    {
      label: 'Progress Update',
      sub: 'Phase, completion % & notes',
      tab: 'student-progress',
      icon: Activity,
      tone: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200/80 dark:border-emerald-800/80'
    },
    {
      label: 'Team & Contribution Split',
      sub: 'Roles, modules & % share',
      tab: 'team',
      icon: Users,
      tone: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 border-indigo-200/80 dark:border-indigo-800/80'
    },
    {
      label: 'IEEE References',
      sub: 'Papers & Section 14 citations',
      tab: 'references',
      icon: BookMarked,
      tone: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 border-blue-200/80 dark:border-blue-800/80'
    },
    {
      label: 'Readiness Checklist',
      sub: 'Pre-viva & export audit',
      tab: 'readiness',
      icon: CheckSquare,
      tone: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/70 border-amber-200/80 dark:border-amber-800/80'
    }
  ];

  const noticeTabs = ['All', 'Deadline', 'Viva Notice', 'Report Guidelines', 'General'];

  return (
    <div className="min-h-screen w-full bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-20 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200/90 dark:border-slate-800 px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 transition-colors">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
            AI Project Mentor
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
            AI Guided Project Progress Tracking Platform with Planning &amp; Mentorship Assistance
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => triggerTab('noticeboard')}
            className="relative w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {activeNotices.length > 0 && (
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
            )}
          </button>

          <div className="hidden sm:flex items-center gap-3 px-3.5 py-1.5 rounded-2xl border border-slate-200/90 dark:border-slate-700/90 bg-slate-50/80 dark:bg-slate-800/80">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0 shadow-2xs">
              {displayName.slice(0, 2)}
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-white">{displayName}</span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800">
                  {displayRole}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{displayEmail}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOutClick}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Full-Page Main Content */}
      <div className="flex-1 w-full px-6 lg:px-8 py-7 space-y-6">
        {actionHint && (
          <div className="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm font-medium flex items-center justify-between">
            <span>{actionHint}</span>
            <button
              type="button"
              onClick={() => setActionHint('')}
              className="text-xs font-bold underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Command Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 dark:from-slate-900 dark:via-blue-950 dark:to-indigo-950 border border-transparent dark:border-slate-800 text-white p-6 sm:p-7 shadow-lg shadow-blue-600/15 dark:shadow-none">
          <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute right-24 -bottom-16 w-48 h-48 rounded-full bg-indigo-300/20 blur-2xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-blue-100" />
                <span>From Project Idea to Final Viva Defense</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-3 leading-tight text-white">
                Welcome back, {displayName}
              </h2>
              <p className="mt-1.5 text-sm sm:text-[15px] text-blue-100 leading-relaxed">
                Architect your blueprint, track bi-weekly sprints and blockers, rehearse viva Q&amp;A,
                and export your 14-section report in one studio.
              </p>
            </div>

            {/* Quick Idea Launcher */}
            <form
              onSubmit={handleQuickLaunch}
              className="w-full lg:w-[440px] bg-white/15 dark:bg-slate-900/90 backdrop-blur-xs border border-white/25 dark:border-blue-500/40 rounded-2xl p-2 flex items-center gap-2 shadow-sm"
            >
              <div className="flex-1 flex items-center gap-2.5 pl-2.5 min-w-0 bg-transparent">
                <Wand2 className="w-4 h-4 text-blue-100 dark:text-blue-400 shrink-0" />
                <input
                  type="text"
                  value={quickIdea}
                  onChange={(e) => setQuickIdea(e.target.value)}
                  placeholder="Enter a project idea to start..."
                  style={{
                    background: 'transparent',
                    backgroundColor: 'transparent',
                    border: 'none',
                    outline: 'none',
                    boxShadow: 'none'
                  }}
                  className="quick-idea-input w-full text-sm font-medium text-white placeholder:text-blue-100/80 dark:placeholder:text-slate-400 py-2"
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: '#2563eb', color: '#ffffff' }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <span>Generate</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </form>
          </div>
        </div>

        {/* 4 Tinted KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50/90 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 border border-blue-200/80 dark:border-slate-800 shadow-2xs hover:shadow-sm hover:-translate-y-0.5 transition-all flex items-start justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Total Projects
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{totalCount}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">All registered blueprints</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-100/90 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
              <FolderOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 border border-emerald-200/80 dark:border-slate-800 shadow-2xs hover:shadow-sm hover:-translate-y-0.5 transition-all flex items-start justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Completed
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{completedCount}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Finalized by faculty</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100/90 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-50/90 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 border border-amber-200/80 dark:border-slate-800 shadow-2xs hover:shadow-sm hover:-translate-y-0.5 transition-all flex items-start justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                In Review
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{inReviewCount}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Pending faculty evaluation</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100/90 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 border border-indigo-200/80 dark:border-slate-800 shadow-2xs hover:shadow-sm hover:-translate-y-0.5 transition-all flex items-start justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                In Progress
              </div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{inProgressCount}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Active development phase</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-100/90 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Quick Studio Shortcuts Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.tab}
                type="button"
                onClick={() => triggerTab(act.tab)}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-blue-50/30 dark:hover:bg-slate-800/80 border border-slate-200/90 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 text-left transition-all cursor-pointer flex items-center justify-between gap-3 group shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${act.tone}`}
                  >
                    <Icon className="w-4 h-4 stroke-[2.25]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                      {act.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{act.sub}</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            );
          })}
        </div>

        {/* Your Project Blueprints */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">Your Project Blueprints</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Click any project to inspect architecture, milestones, bi-weekly logs, and thesis
                export.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              {/* Custom Styled Status Filter Dropdown */}
              <div className="relative" ref={statusDropdownRef}>
                <button
                  type="button"
                  onClick={() => setStatusMenuOpen((prev) => !prev)}
                  aria-expanded={statusMenuOpen}
                  className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-2xs ${
                    statusMenuOpen
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 ring-4 ring-blue-500/10'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span className={`w-2 h-2 rounded-full shrink-0 ${selectedStatusOption.dot}`} />
                  <span>{selectedStatusOption.label}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-extrabold">
                    {selectedStatusOption.count}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform duration-150 ${
                      statusMenuOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                    }`}
                  />
                </button>

                {statusMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-xl py-1.5 z-30">
                    {statusFilterOptions.map((opt) => {
                      const isSelected = statusFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setStatusFilter(opt.id);
                            setStatusMenuOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50/80 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-extrabold'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dot}`} />
                            <span className="truncate">{opt.label}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                                isSelected
                                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {opt.count}
                            </span>
                            {isSelected && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 stroke-[2.5]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => triggerTab('workspace')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>New Project</span>
              </button>
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200/90 dark:border-slate-800 bg-gradient-to-b from-slate-50/70 to-white dark:from-slate-800/40 dark:to-slate-900 px-6 py-12 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/80 border border-blue-100 dark:border-blue-800 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4 shadow-2xs">
                <Folder className="w-7 h-7" />
              </div>
              <h4 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                No project blueprints match this filter
              </h4>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                Generate a new project blueprint or switch status filters to view existing
                submissions.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => triggerTab('workspace')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-600/20 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create First Blueprint</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerTab('mentor')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Ask AI Mentor</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProjects.map((project, index) => {
                const progress = Number(
                  project.progress?.completion_percentage ?? project.progress ?? project.completion ?? 0
                );
                const title =
                  project.project_details?.name || project.title || project.name || 'Untitled Project';
                const domain = project.project_details?.domain || project.domain || 'Capstone Project';
                const status = project.status || project.approval_status || 'Active';
                return (
                  <button
                    key={project.id || project._id || `${title}-${index}`}
                    type="button"
                    onClick={() => onSelectProject && onSelectProject(project)}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-600 bg-white dark:bg-slate-800/60 hover:bg-blue-50/20 dark:hover:bg-slate-800 text-left transition-all cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800">
                          {domain}
                        </span>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">
                          {status}
                        </span>
                      </div>
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 mt-2.5">
                        {title}
                      </h4>
                      {project.summary && (
                        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{project.summary}</p>
                      )}
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        <span>Progress</span>
                        <span>{Math.min(100, Math.max(0, progress))}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Notices Strip */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/80 border border-blue-100 dark:border-blue-800 px-2.5 py-0.5 rounded-md">
                <Bell className="w-3 h-3" />
                <span>Official Broadcasts</span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1.5">
                {showNoticeHistory ? 'Notice History' : 'Active Notices & Deadlines'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!showNoticeHistory &&
                noticeTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setNoticeFilter(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      noticeFilter === tab
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}

              <button
                type="button"
                onClick={() => setShowNoticeHistory((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ml-1 ${
                  showNoticeHistory
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>
                  {showNoticeHistory ? 'Back to Active' : `Notice History (${historyNotices.length})`}
                </span>
              </button>
            </div>
          </div>

          {showNoticeHistory ? (
            historyNotices.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No completed notices in history yet.
              </div>
            ) : (
              <div className="space-y-3">
                {historyNotices.map((notice) => (
                  <div
                    key={notice._key}
                    className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {notice._tag}
                        </span>
                        <span className="text-sm sm:text-base font-bold text-slate-700 dark:text-slate-200">
                          {notice._title}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">{notice._time}</span>
                      </div>
                      {notice._content && (
                        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{notice._content}</p>
                      )}
                      <div className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                        Posted by <strong className="text-slate-600 dark:text-slate-300">{notice._postedBy}</strong>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold shrink-0 self-start sm:self-center">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Completed</span>
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : activeNotices.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              All active notices in this view have been marked done.
            </div>
          ) : (
            <div className="space-y-3">
              {activeNotices.map((notice) => (
                <div
                  key={notice._key}
                  className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${
                          notice._tag.toLowerCase().includes('deadline')
                            ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60'
                            : 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60'
                        }`}
                      >
                        {notice._tag}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        {notice._title}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">{notice._time}</span>
                    </div>
                    {notice._content && (
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{notice._content}</p>
                    )}
                    <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Posted by <strong className="text-slate-700 dark:text-slate-200">{notice._postedBy}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDismissNotice(notice)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 text-xs font-bold transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Done</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}