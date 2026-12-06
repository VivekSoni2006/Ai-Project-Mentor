import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  ChevronDown,
  Check,
  FolderGit2,
  Mail,
  UserCheck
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

function readStoredTeam(proj, title) {
  const slug = getProjectStorageSlug(title || getProjectTitle(proj));
  const key = `project_team_members_${slug}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }

  if (Array.isArray(proj?.team_members)) return proj.team_members;
  if (Array.isArray(proj?.team)) return proj.team;
  return [];
}

function TeamProjectDropdown({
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

export default function TeamPage({
  user: propUser,
  projects: propProjects = [],
  selectedProject = null,
  onProjectsChange
}) {
  const activeUser = propUser?.email || propUser?.user_email ? propUser : getStoredUser();
  const userEmail = (activeUser?.email || activeUser?.user_email || '').trim().toLowerCase();

  const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [members, setMembers] = useState([]);

  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [ownedModules, setOwnedModules] = useState('');
  const [splitPercent, setSplitPercent] = useState(25);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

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
    setMembers(readStoredTeam(activeProject, activeTitle));
    setStatusMessage('');
    setErrorMessage('');
  }, [activeProject, activeTitle]);

  const totalSplit = members.reduce((sum, m) => sum + (Number(m.split) || 0), 0);

  const syncTeamToStorageAndBackend = useCallback(
    async (nextMembers) => {
      setMembers(nextMembers);
      const slug = getProjectStorageSlug(activeTitle);
      const key = `project_team_members_${slug}`;

      try {
        localStorage.setItem(key, JSON.stringify(nextMembers));
      } catch {
        // ignore
      }

      if (projects.length > 0) {
        const updatedProjects = projects.map((p, idx) =>
          idx === selectedIdx
            ? { ...p, team_members: nextMembers, team: nextMembers }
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

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        await fetch(`${API_BASE}/api/project/team`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            project_name: activeTitle,
            team_members: nextMembers
          })
        });
        clearTimeout(timer);
      } catch {
        // local state already saved
      }
    },
    [activeTitle, projects, selectedIdx]
  );

  const sendInviteEmail = async (newMember) => {
    if (!newMember.email) return '';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${API_BASE}/api/project/team/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          project_name: activeTitle,
          invited_by: userEmail || 'Team Lead',
          member_name: newMember.name,
          member_email: newMember.email,
          role: newMember.role,
          split: newMember.split
        })
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        return data?.email_sent
          ? ` Invite email sent to ${newMember.email}.`
          : ` Project access saved for ${newMember.email}.`;
      }
    } catch {
      // ignore mail error
    }
    return ` Project access saved for ${newMember.email}.`;
  };

  const handleAddMember = async (e) => {
    e?.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!memberName.trim()) return;

    const cleanEmail = memberEmail.trim().toLowerCase();
    if (cleanEmail) {
      const alreadyExists = members.some(
        (m) => String(m.email || '').trim().toLowerCase() === cleanEmail
      );
      if (alreadyExists) {
        setErrorMessage(`"${cleanEmail}" is already added to "${activeTitle}".`);
        return;
      }
    }

    const newMember = {
      id: `member-${Date.now()}`,
      name: memberName.trim(),
      email: cleanEmail,
      role: memberRole.trim() || 'Contributor',
      modules: ownedModules.trim() || 'Core Implementation',
      split: Math.max(0, Math.min(100, Number(splitPercent) || 0)),
      canViewProject: Boolean(cleanEmail)
    };

    const nextList = [...members, newMember];
    await syncTeamToStorageAndBackend(nextList);
    const mailNote = await sendInviteEmail(newMember);

    setMemberName('');
    setMemberEmail('');
    setMemberRole('');
    setOwnedModules('');
    setSplitPercent(25);
    setStatusMessage(`Added ${newMember.name} to "${activeTitle}".${mailNote}`);
  };

  const handleRemoveMember = async (memberId) => {
    setErrorMessage('');
    const nextList = members.filter((m) => m.id !== memberId);
    await syncTeamToStorageAndBackend(nextList);
  };

  const handleAutoSplitEvenly = async () => {
    if (members.length === 0) return;
    setErrorMessage('');
    const base = Math.floor(100 / members.length);
    const remainder = 100 - base * members.length;
    const balanced = members.map((m, i) => ({
      ...m,
      split: base + (i === 0 ? remainder : 0)
    }));
    await syncTeamToStorageAndBackend(balanced);
    setStatusMessage('Balanced contribution split evenly across all added members (100% total).');
  };

  return (
    <div className="w-full min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="w-full px-6 lg:px-10 py-7 space-y-6">
        {/* Header Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/70 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
              <Users className="w-3.5 h-3.5" />
              <span>Team Ownership</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-2">
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Team &amp; Contribution Split
              </h1>
              <span
                className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${
                  totalSplit === 100
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                }`}
              >
                Total Split: {totalSplit}%
              </span>
              {members.length > 0 && totalSplit !== 100 && (
                <button
                  type="button"
                  onClick={handleAutoSplitEvenly}
                  className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/80 hover:bg-blue-100 dark:hover:bg-blue-900/80 text-blue-700 dark:text-blue-300 text-[11px] font-bold border border-blue-200 dark:border-blue-800 cursor-pointer"
                >
                  Split Evenly (100%)
                </button>
              )}
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add teammates with their email so they can view this project and receive an invite.{' '}
              <strong className="text-slate-700 dark:text-slate-200">Contribution %</strong> is each
              member&apos;s share of the work out of 100% total (leave as 25 if unsure).
            </p>
          </div>

          <TeamProjectDropdown
            projects={projects}
            selectedIndex={selectedIdx}
            activeTitle={activeTitle}
            activeDomain={activeDomain}
            onSelectIndex={(idx) => setSelectedIdx(idx)}
          />
        </div>

        {/* Add Member Form */}
        <form
          onSubmit={handleAddMember}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Member Name
              </label>
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Member Name"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Member Email
              </label>
              <input
                type="email"
                value={memberEmail}
                onChange={(e) => {
                  setMemberEmail(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="teammate@example.com"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Role
              </label>
              <input
                type="text"
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                placeholder="e.g., Backend & AI"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Owned Modules
              </label>
              <input
                type="text"
                value={ownedModules}
                onChange={(e) => setOwnedModules(e.target.value)}
                placeholder="Modules / Sections"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <div className="lg:col-span-2 flex items-end gap-2">
              <div className="w-20 shrink-0">
                <label
                  htmlFor="contribution-split-input"
                  title="Percentage of project work owned by this member (total across team is out of 100%)"
                  className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1 truncate"
                >
                  Work %
                </label>
                <input
                  id="contribution-split-input"
                  type="number"
                  min={0}
                  max={100}
                  value={splitPercent}
                  onChange={(e) => setSplitPercent(e.target.value)}
                  aria-label="Contribution percentage"
                  className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <button
                type="submit"
                disabled={!memberName.trim()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {statusMessage}
            </div>
          )}
        </form>

        {/* Members List */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Project Team Members ({members.length})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Project:{' '}
              <strong className="text-slate-700 dark:text-slate-200">{activeTitle}</strong>
            </span>
          </div>

          {members.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700/90 bg-slate-50/60 dark:bg-slate-800/40 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No team members added yet. Add teammates above to document module ownership, grant
              project view access, and track contribution percentages.
            </div>
          ) : (
            <div className="space-y-3">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {m.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70 text-[10px] font-bold uppercase">
                        {m.role}
                      </span>
                      {m.email && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70 text-[10px] font-bold">
                          <UserCheck className="w-3 h-3" />
                          <span>Can View Project</span>
                        </span>
                      )}
                    </div>

                    {m.email && (
                      <div className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span className="break-all">{m.email}</span>
                      </div>
                    )}

                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      Modules &amp; Sections:{' '}
                      <strong className="text-slate-800 dark:text-white">{m.modules}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      {m.split}% split
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      title="Remove member"
                      className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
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