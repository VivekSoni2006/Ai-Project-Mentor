import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookMarked,
  Plus,
  Trash2,
  ChevronDown,
  Check,
  FolderGit2,
  ExternalLink
} from 'lucide-react';


const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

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

export function readProjectReferences(proj, title) {
  const slug = getProjectStorageSlug(title || getProjectTitle(proj));
  const refKey = `project_ieee_references_${slug}`;

  try {
    const raw = localStorage.getItem(refKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  if (Array.isArray(proj?.ieee_references) && proj.ieee_references.length > 0) {
    return proj.ieee_references;
  }
  if (Array.isArray(proj?.references) && proj.references.length > 0) {
    return proj.references;
  }

  return [];
}

export function formatReferenceCitation(ref) {
  if (typeof ref === 'string') return ref.trim();
  if (!ref || typeof ref !== 'object') return '';

  const authors = String(ref.authors || '').trim();
  const title = String(ref.title || '').trim();
  const venue = String(ref.venue || ref.journal || '').trim();
  const url = String(ref.url || ref.link || '').trim();

  const parts = [];
  if (authors) parts.push(authors);
  if (title) parts.push(`"${title}"`);
  if (venue) parts.push(venue);
  if (url) parts.push(url);

  return parts.join(', ').trim();
}

function ReferencesProjectDropdown({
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

export default function ReferencesPage({
  user: propUser,
  projects: propProjects = [],
  selectedProject = null,
  onProjectsChange
}) {
  const activeUser = propUser?.email || propUser?.user_email ? propUser : getStoredUser();
  const userEmail = (activeUser?.email || activeUser?.user_email || '').trim().toLowerCase();

  const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [refsList, setRefsList] = useState([]);

  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [venue, setVenue] = useState('');
  const [url, setUrl] = useState('');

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
    setRefsList(readProjectReferences(activeProject, activeTitle));
  }, [activeProject, activeTitle]);

  const persistReferences = useCallback(
    (nextRefs) => {
      setRefsList(nextRefs);
      const slug = getProjectStorageSlug(activeTitle);
      const refKey = `project_ieee_references_${slug}`;

      try {
        localStorage.setItem(refKey, JSON.stringify(nextRefs));
      } catch {
        // ignore
      }

      if (projects.length > 0) {
        const updatedProjects = projects.map((p, idx) =>
          idx === selectedIdx
            ? { ...p, ieee_references: nextRefs, references: nextRefs }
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

  const handleAddReference = (e) => {
    e?.preventDefault();
    if (!title.trim()) return;

    const newEntry = {
      id: `ref-${Date.now()}`,
      title: title.trim(),
      authors: authors.trim(),
      venue: venue.trim(),
      url: url.trim()
    };

    persistReferences([...refsList, newEntry]);
    setTitle('');
    setAuthors('');
    setVenue('');
    setUrl('');
  };

  const handleRemoveReference = (refId) => {
    persistReferences(refsList.filter((r) => r.id !== refId));
  };

  return (
    <div className="w-full min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="w-full px-6 lg:px-10 py-7 space-y-6">
        {/* Header Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
              <BookMarked className="w-3.5 h-3.5" />
              <span>Bibliography &amp; Citations</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              Literature &amp; References Manager
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add references for the selected project; any added references are automatically included in Section 14 of your thesis.
            </p>
          </div>

          <ReferencesProjectDropdown
            projects={projects}
            selectedIndex={selectedIdx}
            activeTitle={activeTitle}
            activeDomain={activeDomain}
            onSelectIndex={(idx) => setSelectedIdx(idx)}
          />
        </div>

        {/* Add Reference Form */}
        <form
          onSubmit={handleAddReference}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Paper / Documentation Title"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <input
              type="text"
              value={authors}
              onChange={(e) => setAuthors(e.target.value)}
              placeholder="Authors (e.g., A. Sharma, R. Verma)"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Journal / Conference & Year (e.g., IEEE Access, 2026)"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Link / DOI URL (Optional)"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!title.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Reference</span>
            </button>
          </div>
        </form>

        {/* Saved References List */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Saved IEEE References ({refsList.length})
          </h2>

          {refsList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700/90 bg-slate-50/60 dark:bg-slate-800/40 px-6 py-6 text-sm text-slate-500 dark:text-slate-400">
              No references added yet for this project. Default thesis references will remain unless you add custom ones above.
            </div>
          ) : (
            <div className="space-y-2.5">
              {refsList.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/60 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      [{idx + 1}] {item.title}
                    </div>
                    {(item.authors || item.venue) && (
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {[item.authors, item.venue].filter(Boolean).join(' • ')}
                      </div>
                    )}
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline break-all"
                      >
                        <span>{item.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveReference(item.id)}
                    title="Remove reference"
                    className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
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