import React, { useEffect, useRef, useState } from 'react';
import {
  User,
  GraduationCap,
  Sliders,
  Bell,
  Moon,
  Sun,
  Download,
  RotateCcw,
  Save,
  CheckCircle2,
  FolderGit2,
  Link2,
  ChevronDown,
  Check
} from 'lucide-react';

const SETTINGS_STORAGE_KEY = 'ai_mentor_portal_settings_v1';

const DEFAULT_SETTINGS = {
  fullName: '',
  email: '',
  rollNumber: '',
  department: 'Computer Engineering',
  graduationYear: '2028',
  facultyAdvisor: '',
  githubUrl: '',
  portfolioUrl: '',
  defaultLevel: 'Intermediate',
  defaultPersona: 'general',
  defaultExportFormat: 'pdf',
  darkMode: false,
  compactMode: false,
  notifyFacultyReviews: true,
  notifyDeadlines: true,
  notifyVivaUpdates: true
};

const LEVEL_OPTIONS = [
  { value: 'Beginner', label: 'Beginner (Simple & Clear)' },
  { value: 'Intermediate', label: 'Intermediate (Practical & Modular)' },
  { value: 'Advanced', label: 'Advanced (Architecture & Scale)' }
];

const PERSONA_OPTIONS = [
  { value: 'general', label: 'Lead Mentor' },
  { value: 'viva', label: 'Viva Examiner' },
  { value: 'architecture', label: 'Architect' },
  { value: 'thesis', label: 'Thesis Guide' },
  { value: 'debugger', label: 'Debugger' }
];

const EXPORT_FORMAT_OPTIONS = [
  { value: 'pdf', label: 'PDF Document (.pdf)' },
  { value: 'docx', label: 'Word Document (.docx)' }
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

function readSavedProjects(propProjects = []) {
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

function applyThemeToDocument(enabled) {
  try {
    const root = document.documentElement;
    if (enabled) {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
    }
    window.dispatchEvent(new Event('theme-updated'));
  } catch {
    // ignore
  }
}

function readSavedSettings(user = {}) {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || 'null');
    const savedTheme = localStorage.getItem('theme');
    const isDark =
      raw && typeof raw.darkMode === 'boolean'
        ? raw.darkMode
        : savedTheme === 'dark';

    return {
      ...DEFAULT_SETTINGS,
      fullName: user?.username || user?.name || '',
      email: user?.email || user?.user_email || '',
      ...(raw && typeof raw === 'object' ? raw : {}),
      darkMode: Boolean(isDark)
    };
  } catch {
    return {
      ...DEFAULT_SETTINGS,
      fullName: user?.username || user?.name || '',
      email: user?.email || user?.user_email || '',
      darkMode: false
    };
  }
}

function SettingsDropdown({ value, options = [], onChange, ariaLabel }) {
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

  const selectedOption =
    options.find((opt) => opt.value === value) || options[0] || { value: '', label: '' };

  return (
    <div className="relative w-full" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`w-full px-3.5 py-2.5 rounded-xl border text-left text-sm font-bold transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
          open
            ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 ring-4 ring-blue-500/15'
            : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 hover:border-blue-400 dark:hover:border-blue-500 text-slate-900 dark:text-white'
        }`}
      >
        <span className="truncate">{selectedOption.label}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40 max-h-64 overflow-y-auto">
          {options.map((opt) => {
            const isSelected = opt.value === selectedOption.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-blue-50/90 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-extrabold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold'
                }`}
              >
                <span className="truncate">{opt.label}</span>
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

export default function SettingsPage({ user: propUser, projects: propProjects = [], onUserUpdated }) {
  const activeUser = propUser?.email || propUser?.username ? propUser : getStoredUser();
  const [form, setForm] = useState(() => {
    const initial = readSavedSettings(activeUser);
    applyThemeToDocument(Boolean(initial.darkMode));
    return initial;
  });
  const [projects, setProjects] = useState(() => readSavedProjects(propProjects));
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  useEffect(() => {
    setProjects(readSavedProjects(propProjects));
  }, [propProjects]);

  useEffect(() => {
    const syncProjects = () => setProjects(readSavedProjects([]));
    window.addEventListener('projects-updated', syncProjects);
    window.addEventListener('storage', syncProjects);
    return () => {
      window.removeEventListener('projects-updated', syncProjects);
      window.removeEventListener('storage', syncProjects);
    };
  }, []);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || activeUser?.username || activeUser?.name || '',
      email: prev.email || activeUser?.email || activeUser?.user_email || ''
    }));
  }, [activeUser?.email, activeUser?.username, activeUser?.name, activeUser?.user_email]);

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'darkMode') {
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
          applyThemeToDocument(Boolean(value));
        } catch {
          // ignore
        }
      }
      return next;
    });
    setSavedBanner('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner('');

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(form));
      applyThemeToDocument(Boolean(form.darkMode));

      const updatedUser = {
        ...activeUser,
        username: form.fullName.trim() || activeUser?.username || 'Student',
        name: form.fullName.trim() || activeUser?.name || 'Student',
        email: form.email.trim() || activeUser?.email || '',
        department: form.department.trim(),
        graduationYear: form.graduationYear.trim(),
        facultyAdvisor: form.facultyAdvisor.trim(),
        githubUrl: form.githubUrl.trim(),
        portfolioUrl: form.portfolioUrl.trim()
      };

      localStorage.setItem('user', JSON.stringify(updatedUser));
      window.dispatchEvent(new Event('user-updated'));
      if (typeof onUserUpdated === 'function') {
        onUserUpdated(updatedUser);
      }
    } catch {
      // ignore storage errors
    }

    setSaving(false);
    setSavedBanner('Profile and portal settings saved.');
  };

  const handleExportBackup = () => {
    try {
      const backup = {
        exportedAt: new Date().toISOString(),
        settings: form,
        projectsCount: projects.length,
        projects
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'project-portal-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      setSavedBanner('Downloaded JSON backup of your profile, settings, and projects.');
    } catch {
      // ignore
    }
  };

  const handleResetDefaults = () => {
    const reset = {
      ...DEFAULT_SETTINGS,
      fullName: form.fullName,
      email: form.email,
      darkMode: false
    };
    setForm(reset);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(reset));
      applyThemeToDocument(false);
    } catch {
      // ignore
    }
    setSavedBanner('Reset preferences to default values.');
  };

  return (
    <div className="w-full min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/80 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-black uppercase tracking-wider">
              <User className="w-3.5 h-3.5" />
              <span>Account &amp; Preferences</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-2">
              Settings &amp; Profile
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Manage your student profile, academic details, AI mentor defaults, and portal preferences.
            </p>
          </div>

          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs shrink-0">
            <FolderGit2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              {projects.length} {projects.length === 1 ? 'Active Project' : 'Active Projects'}
            </span>
          </div>
        </div>

        {savedBanner && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* 1. Student & Academic Profile */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xs space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Student &amp; Academic Profile
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Used on exported reports, project history, and advisor reviews
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="student@institute.edu"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Department / Branch
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  placeholder="Computer Engineering"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Roll / Student ID
                  </label>
                  <input
                    type="text"
                    value={form.rollNumber}
                    onChange={(e) => updateField('rollNumber', e.target.value)}
                    placeholder="e.g. CE-2028-14"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Grad Year
                  </label>
                  <input
                    type="text"
                    value={form.graduationYear}
                    onChange={(e) => updateField('graduationYear', e.target.value)}
                    placeholder="2028"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Faculty Advisor / Guide
                </label>
                <input
                  type="text"
                  value={form.facultyAdvisor}
                  onChange={(e) => updateField('facultyAdvisor', e.target.value)}
                  placeholder="Prof. / Dr. Name"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  GitHub / Portfolio Link
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={form.githubUrl}
                    onChange={(e) => updateField('githubUrl', e.target.value)}
                    placeholder="https://github.com/your-handle"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. AI Mentor & Export Defaults */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xs space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Sliders className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  AI Mentor &amp; Thesis Defaults
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose your default guidance level, mentor persona, and report format
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Default Technical Level
                </label>
                <SettingsDropdown
                  value={form.defaultLevel}
                  options={LEVEL_OPTIONS}
                  onChange={(val) => updateField('defaultLevel', val)}
                  ariaLabel="Default Technical Level"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Default Mentor Persona
                </label>
                <SettingsDropdown
                  value={form.defaultPersona}
                  options={PERSONA_OPTIONS}
                  onChange={(val) => updateField('defaultPersona', val)}
                  ariaLabel="Default Mentor Persona"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Preferred Export Format
                </label>
                <SettingsDropdown
                  value={form.defaultExportFormat}
                  options={EXPORT_FORMAT_OPTIONS}
                  onChange={(val) => updateField('defaultExportFormat', val)}
                  ariaLabel="Preferred Export Format"
                />
              </div>
            </div>
          </section>

          {/* 3. Appearance & Notifications */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Appearance &amp; Notifications
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Customize theme and choose which academic alerts you want to track
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {form.darkMode ? (
                    <Moon className="w-4 h-4 text-blue-400 shrink-0" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">Dark Theme</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Switch portal surfaces between light and dark mode
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form.darkMode)}
                  onChange={(e) => updateField('darkMode', e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Faculty Review &amp; Feedback Alerts
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Highlight when faculty approves, requests revisions, or leaves remarks
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form.notifyFacultyReviews)}
                  onChange={(e) => updateField('notifyFacultyReviews', e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Milestone &amp; Noticeboard Deadlines
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Keep upcoming submission dates and viva notices visible on your dashboard
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form.notifyDeadlines)}
                  onChange={(e) => updateField('notifyDeadlines', e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          </section>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Export JSON Backup</span>
              </button>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Defaults</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}