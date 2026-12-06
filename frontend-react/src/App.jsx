import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Bell, ArrowRight, RotateCcw, CheckCircle2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import FacultyDashboardPage from './pages/FacultyDashboardPage';
import WorkspacePage from './pages/WorkspacePage';
import ProjectHistoryPage from './pages/ProjectHistoryPage';
import ChatMentorPage from './pages/ChatMentorPage';
import KanbanPage from './pages/KanbanPage';
import ThesisDocPage from './pages/ThesisDocPage';
import BenchmarksPage from './pages/BenchmarksPage';
import FacultyReviewPage from './pages/FacultyReviewPage';
import StudentProgressUpdatePage from './pages/StudentProgressUpdatePage';
import BatchProgressTrackerPage from './pages/BatchProgressTrackerPage';
import VivaGradingPage from './pages/VivaGradingPage';
import FacultyThesisCheckerPage from './pages/FacultyThesisCheckerPage';
import VivaMarksSheetPage from './pages/VivaMarksSheetPage';
import VivaSchedulePage from './pages/VivaSchedulePage';
import NoticeboardPage from './pages/NoticeboardPage';
import SettingsPage from './pages/SettingsPage';
import ReferencesPage from './pages/ReferencesPage';
import TeamPage from './pages/TeamPage';
import ReadinessChecklistPage from './pages/ReadinessChecklistPage';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
const SETTINGS_STORAGE_KEY = 'ai_mentor_portal_settings_v1';
const AUTH_USER_STORAGE_KEY = 'ai_mentor_auth_user_v1';
const ACTIVE_TAB_STORAGE_KEY = 'ai_mentor_active_tab_v1';

function getStoredAuthUser() {
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && (parsed.email || parsed.username) ? parsed : null;
  } catch {
    return null;
  }
}

function getStoredTab(fallbackRole = 'Student') {
  try {
    const savedTab = localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
    if (savedTab) return savedTab;
  } catch {
    // ignore storage errors
  }
  return fallbackRole === 'Faculty' ? 'faculty-dashboard' : 'dashboard';
}

function getSavedDarkMode() {
  try {
    const rawSettings = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || 'null');
    if (rawSettings && typeof rawSettings.darkMode === 'boolean') {
      return rawSettings.darkMode;
    }
    return localStorage.getItem('theme') === 'dark';
  } catch {
    return false;
  }
}

function applyRootTheme(isDark) {
  try {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
    }
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const initialStoredUser = getStoredAuthUser();
  const [user, setUser] = useState(initialStoredUser);
  const [showAuth, setShowAuth] = useState(false);
  const [authInitialRole, setAuthInitialRole] = useState('Student');

  const [currentTab, setCurrentTab] = useState(() =>
    getStoredTab(initialStoredUser?.role || 'Student')
  );
  const [activeBlueprint, setActiveBlueprint] = useState(null);
  const [studentProjects, setStudentProjects] = useState([]);
  const [facultySelectedProject, setFacultySelectedProject] = useState(null);
  const [hasUnreadNotice, setHasUnreadNotice] = useState(false);
  const [latestNotice, setLatestNotice] = useState(null);

  // Resubmit revision state
  const [resubmitNote, setResubmitNote] = useState('');
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitBanner, setResubmitBanner] = useState('');

  // Persist user session across refreshes
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
        localStorage.setItem('user', JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  // Persist current tab across refreshes
  useEffect(() => {
    if (!user) return;
    try {
      localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, currentTab);
    } catch {
      // ignore storage errors
    }
  }, [user, currentTab]);

  // Restore saved theme on initial load, user login/logout, and theme updates
  useEffect(() => {
    applyRootTheme(getSavedDarkMode());
  }, [user]);

  useEffect(() => {
    const syncSavedTheme = () => {
      applyRootTheme(getSavedDarkMode());
    };
    window.addEventListener('theme-updated', syncSavedTheme);
    window.addEventListener('storage', syncSavedTheme);
    return () => {
      window.removeEventListener('theme-updated', syncSavedTheme);
      window.removeEventListener('storage', syncSavedTheme);
    };
  }, []);

  // Load student projects on login and keep synced when updated anywhere
  useEffect(() => {
    if (!user?.email || user?.role === 'Faculty') return;

    const fetchProjects = () => {
      axios
        .get(`${API_BASE}/api/user/history?email=${encodeURIComponent(user.email)}`)
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          if (list.length > 0) {
            setStudentProjects(list);
            try {
              localStorage.setItem('studentProjects', JSON.stringify(list));
            } catch {}
          }
        })
        .catch(() => {});
    };

    fetchProjects();

    const syncFromLocal = () => {
      try {
        const localList = JSON.parse(localStorage.getItem('studentProjects') || '[]');
        if (Array.isArray(localList) && localList.length > 0) {
          setStudentProjects(localList);
        }
      } catch {}
    };

    window.addEventListener('projects-updated', syncFromLocal);
    return () => window.removeEventListener('projects-updated', syncFromLocal);
  }, [user]);

  const checkAnnouncements = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/announcements`);
      const list = res.data || [];
      if (list.length > 0) {
        const newest = list[0];
        const newestTs = newest.timestamp || 0;
        const lastSeen = parseInt(localStorage.getItem('last_seen_notice') || '0', 10);
        if (newestTs > lastSeen) {
          setHasUnreadNotice(true);
          setLatestNotice(newest);
        } else {
          setHasUnreadNotice(false);
        }
      } else {
        setHasUnreadNotice(false);
      }
    } catch (e) {
      // ignore network errors
    }
  };

  useEffect(() => {
    if (user && user.role !== 'Faculty') {
      checkAnnouncements();
      const interval = setInterval(checkAnnouncements, 8000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const revisionProject =
    (activeBlueprint &&
    String(activeBlueprint.approval_status || '').toLowerCase().includes('revision')
      ? activeBlueprint
      : null) ||
    studentProjects.find((p) =>
      String(p?.approval_status || '').toLowerCase().includes('revision')
    ) ||
    activeBlueprint ||
    studentProjects[0] ||
    null;

  const canResubmitProject = Boolean(
    revisionProject &&
      String(revisionProject.approval_status || '').toLowerCase().includes('revision')
  );

  const handleResubmitProject = async (e) => {
    e.preventDefault();
    if (!revisionProject) return;
    const projName =
      revisionProject.project_details?.name || revisionProject.name || 'Untitled Project';
    setResubmitting(true);
    setResubmitBanner('');

    try {
      await axios.post(`${API_BASE}/api/student/resubmit`, {
        project_name: projName,
        student_note: resubmitNote.trim()
      });

      const updatedList = studentProjects.map((p) => {
        const name = p.project_details?.name || p.name || '';
        return name.toLowerCase() === projName.toLowerCase()
          ? { ...p, approval_status: 'Pending Review' }
          : p;
      });
      setStudentProjects(updatedList);
      try {
        localStorage.setItem('studentProjects', JSON.stringify(updatedList));
      } catch {}

      if (activeBlueprint) {
        setActiveBlueprint({ ...activeBlueprint, approval_status: 'Pending Review' });
      }
      setResubmitNote('');
      setResubmitBanner(`"${projName}" has been resubmitted for faculty review.`);
    } catch {
      setResubmitBanner('Could not resubmit project. Please check your connection.');
    } finally {
      setResubmitting(false);
    }
  };

  const handleOpenNoticeboard = () => {
    if (latestNotice?.timestamp) {
      localStorage.setItem('last_seen_notice', String(latestNotice.timestamp));
    } else {
      localStorage.setItem('last_seen_notice', String(Date.now()));
    }
    setHasUnreadNotice(false);
    setCurrentTab('noticeboard');
  };

  const handleSidebarClick = (tabId) => {
    if (tabId === 'workspace') {
      setActiveBlueprint(null);
    }
    if (tabId === 'noticeboard') {
      if (latestNotice?.timestamp) {
        localStorage.setItem('last_seen_notice', String(latestNotice.timestamp));
      } else {
        localStorage.setItem('last_seen_notice', String(Date.now()));
      }
      setHasUnreadNotice(false);
    }
    setResubmitBanner('');
    setCurrentTab(tabId);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_TAB_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setUser(null);
    setShowAuth(false);
    setAuthInitialRole('Student');
    setActiveBlueprint(null);
    setStudentProjects([]);
    setFacultySelectedProject(null);
    setCurrentTab('dashboard');
    setHasUnreadNotice(false);
    setResubmitBanner('');
    applyRootTheme(getSavedDarkMode());
  };

  // Public Unauthenticated Flow
  if (!user) {
    if (showAuth) {
      return (
        <AuthPage
          initialRole={authInitialRole}
          onBackToLanding={() => setShowAuth(false)}
          onAuthSuccess={(userData) => {
            setUser(userData);
            setShowAuth(false);
            const nextTab = userData.role === 'Faculty' ? 'faculty-dashboard' : 'dashboard';
            setCurrentTab(nextTab);
            try {
              localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(userData));
              localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, nextTab);
            } catch {}
          }}
        />
      );
    }

    return (
      <LandingPage
        onSelectRole={(role) => {
          setAuthInitialRole(role === 'faculty' ? 'Faculty' : 'Student');
          setShowAuth(true);
        }}
        onEnterStudent={() => {
          setAuthInitialRole('Student');
          setShowAuth(true);
        }}
        onEnterFaculty={() => {
          setAuthInitialRole('Faculty');
          setShowAuth(true);
        }}
      />
    );
  }

  // Authenticated Portal View
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={handleSidebarClick}
        userRole={user?.role || 'Student'}
        user={user}
        hasUnreadNotice={hasUnreadNotice}
        unreadNoticeCount={hasUnreadNotice ? 1 : 0}
        canResubmitProject={canResubmitProject}
      />

      <main className="flex-1 h-full overflow-y-auto overflow-x-hidden bg-slate-50 dark:bg-slate-950">
        {hasUnreadNotice && user?.role !== 'Faculty' && currentTab !== 'noticeboard' && (
          <div className="bg-slate-900 border-b border-blue-600 text-white px-6 py-3 shadow-md flex items-center justify-between shrink-0">
            <button
              onClick={handleOpenNoticeboard}
              className="flex items-center gap-3 text-left hover:underline cursor-pointer group flex-1"
            >
              <span className="relative flex h-3 w-3 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-black uppercase tracking-wider">
                  <Bell className="w-3.5 h-3.5" />
                  Notice Alert
                </span>
                <span className="text-sm font-black tracking-tight">
                  New Faculty Announcement Posted{latestNotice?.title ? `: "${latestNotice.title}"` : ''}
                </span>
              </div>
            </button>
            <button
              onClick={handleOpenNoticeboard}
              className="ml-4 px-3.5 py-1.5 bg-blue-600 text-white hover:bg-blue-500 text-xs font-black rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5"
            >
              <span>Open Noticeboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="min-h-full">
          {currentTab === 'dashboard' && (
            <DashboardPage
              user={user}
              projects={studentProjects}
              onSignOut={handleLogout}
              onLogout={handleLogout}
              hasUnreadNotice={hasUnreadNotice}
              onOpenNoticeboard={handleOpenNoticeboard}
              onNavigateToWorkspace={() => {
                setActiveBlueprint(null);
                setCurrentTab('workspace');
              }}
              onSelectProject={(proj) => {
                setActiveBlueprint({ ...proj });
                setCurrentTab('workspace');
              }}
            />
          )}

          {currentTab === 'faculty-dashboard' && (
            <FacultyDashboardPage
              user={user}
              onLogout={handleLogout}
              onNavigateToReview={() => setCurrentTab('review')}
              onSelectProjectForReview={(proj) => {
                setFacultySelectedProject(proj);
                setCurrentTab('review');
              }}
            />
          )}

          {currentTab === 'workspace' && (
            <WorkspacePage
              user={user}
              selectedBlueprint={activeBlueprint}
            />
          )}

          {currentTab === 'student-progress' && (
            <StudentProgressUpdatePage
              user={user}
              projects={studentProjects}
              activeBlueprint={activeBlueprint}
              selectedProject={activeBlueprint}
              onNavigate={setCurrentTab}
              onProjectUpdated={(updatedList) => setStudentProjects(updatedList)}
            />
          )}

          {currentTab === 'history' && (
            <ProjectHistoryPage
              user={user}
              onSelectProject={(proj) => {
                setActiveBlueprint(proj);
                setCurrentTab('workspace');
              }}
            />
          )}

          {currentTab === 'resubmit' && (
            <div className="p-6 sm:p-10 max-w-3xl mx-auto space-y-6">
              <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  Revision Resubmission
                </span>
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
                  Resubmit Blueprint for Review
                </h1>
              </div>

              {resubmitBanner && (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{resubmitBanner}</span>
                </div>
              )}

              {revisionProject ? (
                <form
                  onSubmit={handleResubmitProject}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xs space-y-5"
                >
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                      Project
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                      {revisionProject.project_details?.name || revisionProject.name}
                    </h2>
                    <div className="text-xs font-bold text-amber-700 dark:text-amber-400 mt-1">
                      Current Status: {revisionProject.approval_status || 'Pending Review'}
                    </div>
                  </div>

                  {revisionProject.faculty_feedback && (
                    <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/70 text-sm text-slate-700 dark:text-slate-200">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-400 mb-1">
                        Faculty Feedback
                      </span>
                      {revisionProject.faculty_feedback}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                      Summary of Changes Made
                    </label>
                    <textarea
                      rows={4}
                      value={resubmitNote}
                      onChange={(e) => setResubmitNote(e.target.value)}
                      placeholder="Describe how you updated your scope, problem statement, or architecture..."
                      className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={resubmitting}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{resubmitting ? 'Resubmitting...' : 'Resubmit for Faculty Review'}</span>
                  </button>
                </form>
              ) : (
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-sm text-slate-500">
                  No project found for resubmission.
                </div>
              )}
            </div>
          )}

          {currentTab === 'kanban' && (
            <KanbanPage
              user={user}
              activeBlueprint={activeBlueprint}
            />
          )}

          {currentTab === 'mentor' && (
            <ChatMentorPage
              user={user}
              activeBlueprint={activeBlueprint}
              projects={studentProjects}
            />
          )}

          {currentTab === 'thesis' && (
            <ThesisDocPage
              user={user}
              projects={studentProjects}
              selectedProject={activeBlueprint}
              onProjectsChange={(updatedList) => setStudentProjects(updatedList)}
            />
          )}

          {currentTab === 'references' && (
            <ReferencesPage
              user={user}
              projects={studentProjects}
              selectedProject={activeBlueprint}
              onProjectsChange={(updatedList) => setStudentProjects(updatedList)}
            />
          )}

          {currentTab === 'team' && (
            <TeamPage
              user={user}
              projects={studentProjects}
              selectedProject={activeBlueprint}
              onProjectsChange={(updatedList) => setStudentProjects(updatedList)}
            />
          )}

          {currentTab === 'readiness' && (
            <ReadinessChecklistPage
              user={user}
              projects={studentProjects}
              selectedProject={activeBlueprint}
              onProjectsChange={(updatedList) => setStudentProjects(updatedList)}
            />
          )}

          {currentTab === 'noticeboard' && (
            <NoticeboardPage
              user={user}
              onMarkNoticesRead={() => setHasUnreadNotice(false)}
            />
          )}

          {currentTab === 'showcase' && (
            <BenchmarksPage
              user={user}
            />
          )}

          {currentTab === 'review' && (
            <FacultyReviewPage
              user={user}
              selectedProject={facultySelectedProject}
              onClearSelectedProject={() => setFacultySelectedProject(null)}
            />
          )}

          {currentTab === 'faculty-progress' && (
            <BatchProgressTrackerPage
              user={user}
            />
          )}

          {currentTab === 'viva-grading' && (
            <VivaGradingPage
              user={user}
            />
          )}

          {currentTab === 'thesis-checker' && (
            <FacultyThesisCheckerPage
              user={user}
            />
          )}

          {currentTab === 'viva-marksheet' && (
            <VivaMarksSheetPage
              user={user}
            />
          )}

          {currentTab === 'viva-schedule' && (
            <VivaSchedulePage
              user={user}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsPage
              user={user}
              projects={studentProjects}
              onUserUpdated={(nextUser) => setUser(nextUser)}
            />
          )}
        </div>
      </main>
    </div>
  );
}