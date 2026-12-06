import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Plus,
  Trash2,
  ChevronDown,
  Check,
  FolderGit2,
  Square,
  CheckSquare,
  RotateCcw
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const DEFAULT_COMMON_TASKS = [
  {
    id: 'common-1',
    title: 'Project problem statement and scope finalized',
    tag: 'PLANNING',
    completed: false
  },
  {
    id: 'common-2',
    title: 'Core features and user flows implemented and tested',
    tag: 'IMPLEMENTATION',
    completed: false
  },
  {
    id: 'common-3',
    title: 'Edge cases, error handling, and data persistence verified',
    tag: 'TESTING',
    completed: false
  },
  {
    id: 'common-4',
    title: '14-section thesis manuscript reviewed and references added',
    tag: 'DOCUMENTATION',
    completed: false
  },
  {
    id: 'common-5',
    title: 'Final PDF / DOCX report exported and demo rehearsed',
    tag: 'SUBMISSION',
    completed: false
  }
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

function getProjectStorageSlug(title) {
  return encodeURIComponent(String(title || 'default_project').trim().toLowerCase());
}

function cloneDefaultTasks() {
  return DEFAULT_COMMON_TASKS.map((t, idx) => ({
    ...t,
    id: `${t.id}-${Date.now()}-${idx}`
  }));
}

function readStoredChecklist(proj, title) {
  const slug = getProjectStorageSlug(title || getProjectTitle(proj));
  const key = `project_readiness_tasks_${slug}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }

  if (Array.isArray(proj?.readiness_checklist)) {
    return proj.readiness_checklist;
  }

  return cloneDefaultTasks();
}

function ChecklistProjectDropdown({
  projects = [],
  selectedIndex = 0,
  activeTitle = 'Capstone Project',
  activeDomain = 'Computer Engineering',
  onSelectIndex
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const hasProjects = Array.isArray(projects) && projects.length > 0;

  return (
    <div className="relative w-full lg:w-[460px]" ref={boxRef}>
      <button
        type="button"
        onClick={() => hasProjects && setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`w-full px-4 py-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
          hasProjects ? 'cursor-pointer' : 'cursor-default'
        } ${
          open
            ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/50 ring-4 ring-blue-500/15'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:border-blue-400 dark:hover:border-blue-500 shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <FolderGit2 className="w-4 h-4 stroke-[2.25]" />
          </div>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
            {activeTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/80">
            {activeDomain}
          </span>
          {hasProjects && (
            <ChevronDown
              className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform duration-150 ${
                open ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
              }`}
            />
          )}
        </div>
      </button>

      {open && hasProjects && (
        <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40 max-h-72 overflow-y-auto">
          {projects.map((proj, idx) => {
            const pTitle = getProjectTitle(proj, idx);
            const pDomain = getProjectDomain(proj);
            const isSelected = idx === selectedIndex;

            return (
              <button
                key={`${pTitle}-${idx}`}
                type="button"
                onClick={() => {
                  onSelectIndex(idx);
                  setOpen(false);
                }}
                className={`w-full px-4 py-3 text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-blue-50/90 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-extrabold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm truncate">{pTitle}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mt-0.5">
                    {pDomain}
                  </div>
                </div>
                {isSelected && (
                  <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 stroke-[2.5] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ReadinessChecklistPage({
  user: propUser,
  projects: propProjects = [],
  selectedProject = null,
  onProjectsChange
}) {
  const activeUser = propUser?.email || propUser?.user_email ? propUser : getStoredUser();
  const userEmail = (activeUser?.email || activeUser?.user_email || '').trim().toLowerCase();

  const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [tasks, setTasks] = useState([]);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskTag, setTaskTag] = useState('CUSTOM');

  const onProjectsChangeRef = useRef(onProjectsChange);
  useEffect(() => {
    onProjectsChangeRef.current = onProjectsChange;
  }, [onProjectsChange]);

  useEffect(() => {
    let cancelled = false;
    const localList = readLocalProjects(propProjects);
    if (localList.length > 0 && !cancelled) {
      setProjects(localList);
    }

    if (!userEmail) return;

    (async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(
          `${API_BASE}/api/user/history?email=${encodeURIComponent(userEmail)}`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0 && !cancelled) {
          setProjects(data);
          try {
            localStorage.setItem('studentProjects', JSON.stringify(data));
          } catch {
            // ignore
          }
          onProjectsChangeRef.current?.(data);
        }
      } catch {
        // keep local projects if offline
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userEmail]);

  useEffect(() => {
    if (!selectedProject || projects.length === 0) return;
    const targetName = getProjectTitle(selectedProject).toLowerCase();
    const foundIdx = projects.findIndex(
      (p, idx) => getProjectTitle(p, idx).toLowerCase() === targetName
    );
    if (foundIdx >= 0) {
      setSelectedIdx(foundIdx);
    }
  }, [selectedProject, projects]);

  const activeProject = projects[selectedIdx] || selectedProject || null;
  const activeTitle = getProjectTitle(activeProject, selectedIdx);
  const activeDomain = getProjectDomain(activeProject);

  useEffect(() => {
    setTasks(readStoredChecklist(activeProject, activeTitle));
  }, [activeProject, activeTitle]);

  const persistTasks = useCallback(
    (nextTasks) => {
      setTasks(nextTasks);
      const slug = getProjectStorageSlug(activeTitle);
      const key = `project_readiness_tasks_${slug}`;

      try {
        localStorage.setItem(key, JSON.stringify(nextTasks));
      } catch {
        // ignore
      }

      if (projects.length > 0) {
        const updatedProjects = projects.map((p, idx) =>
          idx === selectedIdx
            ? { ...p, readiness_checklist: nextTasks }
            : p
        );
        setProjects(updatedProjects);
        try {
          localStorage.setItem('studentProjects', JSON.stringify(updatedProjects));
        } catch {
          // ignore
        }
        onProjectsChangeRef.current?.(updatedProjects);
      }
    },
    [activeTitle, projects, selectedIdx]
  );

  const handleAddTask = (e) => {
    e?.preventDefault();
    const cleanTitle = taskTitle.trim();
    if (!cleanTitle) return;

    const newTask = {
      id: `task-${Date.now()}`,
      title: cleanTitle,
      tag: (taskTag || 'CUSTOM').trim().toUpperCase(),
      completed: false
    };

    persistTasks([...tasks, newTask]);
    setTaskTitle('');
  };

  const handleToggleTask = (taskId) => {
    persistTasks(
      tasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      )
    );
  };

  const handleDeleteTask = (taskId) => {
    persistTasks(tasks.filter((t) => t.id !== taskId));
  };

  const handleRestoreCommonTasks = () => {
    persistTasks(cloneDefaultTasks());
  };

  const completedCount = tasks.filter((t) => Boolean(t.completed)).length;
  const readinessPercent =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="w-full min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="w-full px-6 lg:px-10 py-7 space-y-6">
        {/* Header Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Pre-Submission Audit</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              Submission Readiness Checklist
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Start with common project milestones and add your own custom tasks for the selected project.
            </p>
          </div>

          <ChecklistProjectDropdown
            projects={projects}
            selectedIndex={selectedIdx}
            activeTitle={activeTitle}
            activeDomain={activeDomain}
            onSelectIndex={(idx) => setSelectedIdx(idx)}
          />
        </div>

        {/* Overall Readiness Bar */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
              Overall Submission Readiness
            </span>
            <span className="text-lg font-extrabold text-blue-600 dark:text-blue-400">
              {readinessPercent}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-200"
              style={{ width: `${readinessPercent}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {completedCount} of {tasks.length} tasks completed for{' '}
            <strong className="text-slate-700 dark:text-slate-200">{activeTitle}</strong>
          </div>
        </div>

        {/* Add Task Form */}
        <form
          onSubmit={handleAddTask}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Add Custom Task
            </label>
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Enter a custom task to add to this project..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="sm:w-44">
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
              Category Tag
            </label>
            <input
              type="text"
              value={taskTag}
              onChange={(e) => setTaskTag(e.target.value)}
              placeholder="CUSTOM"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-bold uppercase text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <button
            type="submit"
            disabled={!taskTitle.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed sm:h-[46px]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add</span>
          </button>
        </form>

        {/* Checklist Items */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Checklist ({tasks.length})
            </h2>

            {tasks.length === 0 && (
              <button
                type="button"
                onClick={handleRestoreCommonTasks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Common Tasks</span>
              </button>
            )}
          </div>

          {tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700/90 bg-slate-50/60 dark:bg-slate-800/40 px-6 py-8 text-center space-y-1">
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-300">
                No tasks in this list right now.
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Add a custom task above whenever you need one, or restore the default common tasks.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="p-4 bg-white dark:bg-slate-900/80 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-4"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
                    )}
                    <span
                      className={`text-sm font-semibold break-words ${
                        task.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700 text-[10px] font-extrabold uppercase tracking-wider">
                      {task.tag || 'CUSTOM'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      title="Delete task"
                      className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}