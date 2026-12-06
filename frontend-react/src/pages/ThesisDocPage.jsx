import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Download,
  Copy,
  Check,
  Eye,
  Pencil,
  RotateCcw,
  Save,
  ChevronDown,
  FolderGit2
} from 'lucide-react';
import { readProjectReferences, formatReferenceCitation } from './ReferencesPage';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const THESIS_SECTIONS = [
  '1. Abstract',
  '2. Introduction',
  '3. Problem Statement',
  '4. Objectives',
  '5. Literature Review',
  '6. Methodology',
  '7. System Architecture',
  '8. Technologies',
  '9. Implementation',
  '10. Testing & Validation',
  '11. Results & Discussions',
  '12. Future Scope',
  '13. Conclusion',
  '14. References'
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

function getProjectProblem(proj) {
  return (
    proj?.project_details?.problem_statement ||
    proj?.problem_statement ||
    proj?.problem ||
    proj?.summary ||
    ''
  );
}

function isShortOutlineOnly(text = '') {
  const clean = String(text || '').trim();
  if (!clean) return true;
  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
  return lines.length < 36 && clean.length < 1800;
}

function mergeAddedReferencesIntoManuscript(manuscriptText, proj, title) {
  const baseText = String(manuscriptText || '');
  const addedRefs = readProjectReferences(proj, title);
  if (!Array.isArray(addedRefs) || addedRefs.length === 0) {
    return baseText;
  }

  const formattedLines = addedRefs
    .map((r) => formatReferenceCitation(r))
    .filter(Boolean)
    .filter((line) => !baseText.toLowerCase().includes(line.toLowerCase()))
    .map((line) => `- ${line}`);

  if (formattedLines.length === 0) {
    return baseText;
  }

  const additionBlock = `\n${formattedLines.join('\n')}`;
  const sec14Regex = /(^|\n)(14\.\s+References[^\n]*)/i;

  if (sec14Regex.test(baseText)) {
    return `${baseText.trimEnd()}${additionBlock}\n`;
  }

  return `${baseText.trimEnd()}\n\n14. References${additionBlock}\n`;
}

function buildDetailedThesisManuscript(proj, fallbackName = 'Capstone Project') {
  const title = getProjectTitle(proj) || fallbackName;
  const domain = getProjectDomain(proj);
  const duration = proj?.project_details?.duration_months || proj?.duration_months || 3;
  const problem =
    getProjectProblem(proj) ||
    `Existing workflows in ${domain} often rely on fragmented tools, manual coordination, and inconsistent tracking, resulting in delays and limited visibility.`;
  const scopeText =
    proj?.scope_definition ||
    `The system covers end-to-end project planning, structured data management, role-based workflows, progress tracking, and report export tailored to ${domain}.`;
  const stackText =
    proj?.technology_stack ||
    'Frontend interface (React + Tailwind CSS), backend service layer (FastAPI / REST APIs), persistent storage (MongoDB / PostgreSQL), and AI/evaluation modules.';
  const planText =
    proj?.time_planning ||
    proj?.timeline_milestones ||
    `Executed across a ${duration}-month roadmap covering requirement analysis, core module implementation, integration testing, and final evaluation.`;

  return [
    `1. Abstract\nThis thesis report presents the design, architecture, implementation, and evaluation of "${title}" within the domain of ${domain}. The project addresses key operational and technical limitations identified in current practices by providing a structured, reliable, and extensible software solution over a ${duration}-month development cycle. Core modules were engineered to streamline workflows, maintain consistent data state, and support clear verification across development stages. Evaluation results and test scenarios demonstrate practical usability, maintainability, and readiness for real-world academic and applied demonstration.`,

    `2. Introduction\nModern software systems in ${domain} require structured organization, clear milestones, and dependable data handling from initial ideation through final delivery. Students and practitioners frequently face challenges translating conceptual requirements into well-architected, testable implementations within fixed academic timelines.\n\n"${title}" was conceptualized to bridge this gap by offering a focused, end-to-end solution aligned with the core problem statement. The report documents the motivation behind the system, key design decisions, implementation details, validation results, and potential extensions for future work.`,

    `3. Problem Statement\n${problem}\n\nWithout a unified and well-structured approach, teams encounter fragmented records, unclear task boundaries, late-stage integration bottlenecks, and difficulty validating whether all functional requirements are met before evaluation. Addressing these gaps requires clear scope boundaries, modular backend and frontend components, and repeatable verification steps.`,

    `4. Objectives\n- Design and implement a cohesive, modular architecture for "${title}" tailored to ${domain}.\n- Resolve the core challenges outlined in the problem statement with intuitive user workflows and predictable state persistence.\n- Integrate reliable data storage, validation, and error handling across client and server layers.\n- Conduct systematic testing across core features and edge cases to ensure stability and accuracy.\n- Produce complete technical documentation, architecture summaries, and presentation-ready deliverables.`,

    `5. Literature Review\nPrior work in ${domain} and applied software engineering highlights the importance of modular system design, clear separation of concerns, and structured milestone tracking. Traditional ad-hoc approaches—such as scattered notes, manual tracking sheets, and tightly coupled scripts—often scale poorly as feature complexity and data volume grow.\n\nContemporary engineering practices favor clean API boundaries, schema-backed or persisted state management, and iterative validation cycles. "${title}" builds upon these established principles by combining structured workflows with practical, domain-specific functionality suited to a ${duration}-month engineering timeline.`,

    `6. Methodology\n${planText}\n\nThe project followed an iterative engineering methodology divided into requirement analysis, system design, incremental module development, testing, and documentation. Each iteration prioritized a working vertical slice before layering refinements, edge-case guards, and UI polish, reducing integration risk toward the final milestone.`,

    `7. System Architecture\nThe architecture of "${title}" separates presentation, business logic, and data persistence into distinct, maintainable layers:\n- Client / Presentation Layer: Provides interactive views, forms, status indicators, and user feedback controls.\n- Application / API Layer: Handles request validation, business rules, workflow orchestration, and structured responses.\n- Data & Persistence Layer: Stores project records, state updates, and history reliably while supporting retrieval and updates.\n\nThis layered separation allows individual components to evolve independently while keeping data flow transparent and easy to debug.`,

    `8. Technologies\n${stackText}\n\nTechnologies were selected to balance development speed, readability, reliability, and ease of deployment within a ${duration}-month academic schedule. Standard interfaces and modular packages were preferred over overly complex dependencies so the codebase remains straightforward to test, maintain, and defend during review.`,

    `9. Implementation\n${scopeText}\n\nImplementation progressed from core data models and backend endpoints to interactive frontend screens and state synchronization. Input validation, loading states, and error fallbacks were incorporated so user actions behave predictably under normal usage as well as invalid inputs or network interruptions.`,

    `10. Testing & Validation\nValidation focused on functional correctness, state persistence across reloads/navigation, boundary inputs, and error recovery:\n- Functional Flow Testing: Verified primary user journeys, creation/update actions, and status transitions.\n- Edge Case & Input Testing: Checked empty/invalid inputs, missing records, and filter/search behavior.\n- Integration & Persistence Checks: Confirmed frontend state stays synchronized with stored data and backend responses.`,

    `11. Results & Discussions\n"${title}" successfully fulfills its core objectives for ${domain}, delivering a functional system aligned with the ${duration}-month plan. Key strengths include structured workflows, clear user feedback, and modular organization that simplifies maintenance.\n\nTrade-offs were made intentionally—such as prioritizing core reliability and clear scope boundaries over secondary features—to ensure a stable, demonstrable system within time constraints.`,

    `12. Future Scope\n- Expand analytics, reporting, and export formats to support deeper tracking and evaluation.\n- Add finer-grained role permissions, audit trails, and automated notifications for multi-user teams.\n- Optimize performance, caching, and automated test coverage for larger datasets and production scale.`,

    `13. Conclusion\n"${title}" demonstrates a complete engineering lifecycle from problem identification and architectural design to implementation and validation in ${domain}. By structuring requirements clearly and verifying each component iteratively, the project establishes a solid technical foundation and comprehensive documentation for evaluation and defense.`,

    `14. References\n- Sommerville, I. (2016). Software Engineering (10th ed.). Pearson.\n- Pressman, R. S., & Maxim, B. R. (2020). Software Engineering: A Practitioner's Approach (9th ed.). McGraw-Hill.\n- Kleppmann, M. (2017). Designing Data-Intensive Applications. O'Reilly Media.\n- Official Documentation for selected frontend, backend, database, and AI/ML frameworks used in "${title}".`
  ].join('\n\n');
}

function ThesisProjectDropdown({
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
            ? 'border-blue-500 bg-blue-50/30 ring-4 ring-blue-500/10'
            : 'border-slate-300 bg-white hover:border-blue-400 shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FolderGit2 className="w-4 h-4 stroke-[2.25]" />
          </div>
          <span className="text-sm font-extrabold text-slate-900 truncate">
            {activeTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200/70">
            {activeDomain}
          </span>
          {hasProjects && (
            <ChevronDown
              className={`w-4 h-4 text-slate-500 transition-transform duration-150 ${
                open ? 'rotate-180 text-blue-600' : ''
              }`}
            />
          )}
        </div>
      </button>

      {open && hasProjects && (
        <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-40 max-h-72 overflow-y-auto">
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
                    ? 'bg-blue-50/90 text-blue-700 font-extrabold'
                    : 'text-slate-700 hover:bg-slate-50 font-semibold'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm truncate">{pTitle}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                    {pDomain}
                  </div>
                </div>
                {isSelected && (
                  <Check className="w-4 h-4 text-blue-600 stroke-[2.5] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ThesisDocPage({
  user: propUser,
  projects: propProjects = [],
  selectedProject = null,
  onProjectsChange
}) {
  const activeUser = propUser?.email || propUser?.user_email ? propUser : getStoredUser();
  const userEmail = (activeUser?.email || activeUser?.user_email || '').trim().toLowerCase();

  const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [manuscript, setManuscript] = useState('');
  const [mode, setMode] = useState('edit');
  const [savedFlag, setSavedFlag] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [exportingFormat, setExportingFormat] = useState('');
  const [exportError, setExportError] = useState('');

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
        // Keep local projects if backend is unreachable; do not loop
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

  const loadManuscriptForProject = useCallback((proj, title) => {
    const savedKey = `thesis_manuscript_${encodeURIComponent(String(title || '').trim().toLowerCase())}`;
    let savedLocal = '';
    try {
      savedLocal = localStorage.getItem(savedKey) || '';
    } catch {
      // ignore
    }

    const existing = savedLocal || proj?.full_thesis_report || '';
    const baseManuscript =
      existing && !isShortOutlineOnly(existing)
        ? existing
        : buildDetailedThesisManuscript(proj, title);

    setManuscript(mergeAddedReferencesIntoManuscript(baseManuscript, proj, title));
    setSavedFlag(false);
    setCopiedFlag(false);
    setExportError('');
  }, []);

  useEffect(() => {
    loadManuscriptForProject(activeProject, activeTitle);
  }, [activeProject, activeTitle, loadManuscriptForProject]);

  const handleSaveManuscript = async () => {
    const savedKey = `thesis_manuscript_${encodeURIComponent(String(activeTitle || '').trim().toLowerCase())}`;
    try {
      localStorage.setItem(savedKey, manuscript);
    } catch {
      // ignore
    }

    const updatedList = projects.map((p, idx) =>
      idx === selectedIdx ? { ...p, full_thesis_report: manuscript } : p
    );
    if (updatedList.length > 0) {
      setProjects(updatedList);
      try {
        localStorage.setItem('studentProjects', JSON.stringify(updatedList));
      } catch {
        // ignore
      }
      onProjectsChangeRef.current?.(updatedList);
    }

    try {
      await fetch(`${API_BASE}/api/project/full-thesis`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: activeTitle,
          report: manuscript
        })
      });
    } catch {
      // keep local save
    }

    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2500);
  };

  const handleRegenerateDetailed = async () => {
    setRegenerating(true);
    try {
      const detailed = mergeAddedReferencesIntoManuscript(
        buildDetailedThesisManuscript(activeProject, activeTitle),
        activeProject,
        activeTitle
      );
      setManuscript(detailed);
      const savedKey = `thesis_manuscript_${encodeURIComponent(String(activeTitle || '').trim().toLowerCase())}`;
      try {
        localStorage.setItem(savedKey, detailed);
      } catch {
        // ignore
      }
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(manuscript);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleExport = async (format = 'pdf') => {
    if (exportingFormat) return;
    setExportError('');
    setExportingFormat(format);

    const safeTitle = activeTitle || 'Capstone_Project';
    const cleanBaseName = safeTitle.replace(/[^a-zA-Z0-9_-]/g, '_');
    const finalManuscript = mergeAddedReferencesIntoManuscript(
      manuscript,
      activeProject,
      safeTitle
    );
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const endpoint =
        format === 'docx'
          ? `${API_BASE}/api/export/thesis-docx`
          : `${API_BASE}/api/export/thesis-pdf`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          project_name: safeTitle,
          manuscript_text: finalManuscript,
          domain: activeDomain,
          duration_months:
            activeProject?.project_details?.duration_months ||
            activeProject?.duration_months ||
            3
        })
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(errText || `Export failed with status ${res.status}`);
      }

      const blob = await res.blob();
      if (!blob || blob.size < 100) {
        throw new Error('Generated file was empty.');
      }

      const suffix = format === 'docx' ? 'Full_Thesis.docx' : 'Full_Thesis.pdf';
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cleanBaseName}_${suffix}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 2000);
    } catch (err) {
      clearTimeout(timeoutId);
      const isAbort = err?.name === 'AbortError';
      setExportError(
  isAbort
    ? `Export timed out after 12 seconds. Verify FastAPI is running on ${API_BASE}.`
    : err?.message || `Could not download file. Verify FastAPI is running on ${API_BASE}.`
);
    } finally {
      setExportingFormat('');
    }
  };

  const previewBlocks = useMemo(() => {
    const paragraphs = String(manuscript || '')
      .split(/\n\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    return paragraphs.map((block, idx) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      const firstLine = lines[0] || '';
      const isHeading = THESIS_SECTIONS.some((sec) =>
        firstLine.toLowerCase().startsWith(sec.toLowerCase())
      );

      if (isHeading) {
        return {
          id: idx,
          type: 'section',
          heading: firstLine,
          bodyLines: lines.slice(1)
        };
      }
      return {
        id: idx,
        type: 'paragraph',
        text: block
      };
    });
  }, [manuscript]);

  return (
    <div className="w-full px-6 lg:px-10 py-7 space-y-6 bg-slate-50/60 min-h-screen text-slate-900">
      {/* Top Bar */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/70 text-blue-700 text-xs font-extrabold uppercase tracking-wider">
            <FileText className="w-3.5 h-3.5" />
            <span>14-Section Thesis Studio</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Thesis &amp; Report Export
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Edit your detailed 14-section thesis manuscript, switch between Edit and Preview, save changes, or export.
          </p>
        </div>

        <div className="flex flex-col items-stretch lg:items-end gap-3">
          <ThesisProjectDropdown
            projects={projects}
            selectedIndex={selectedIdx}
            activeTitle={activeTitle}
            activeDomain={activeDomain}
            onSelectIndex={(idx) => setSelectedIdx(idx)}
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'edit'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'preview'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveManuscript}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                savedFlag
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
              }`}
            >
              {savedFlag ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
              <span>{savedFlag ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              disabled={regenerating}
              onClick={handleRegenerateDetailed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
              <span>Detailed Draft</span>
            </button>
          </div>
        </div>
      </div>

      {/* Manuscript Card */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Manuscript: {activeTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Domain: <strong className="text-slate-700">{activeDomain}</strong> • Mode:{' '}
              <strong className="text-slate-700 capitalize">{mode}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              {copiedFlag ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedFlag ? 'Copied' : 'Copy Text'}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingFormat === 'pdf' ? 'Exporting PDF...' : 'Export PDF'}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExport('docx')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-50 text-blue-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingFormat === 'docx' ? 'Exporting DOCX...' : 'Export DOCX'}</span>
            </button>
          </div>
        </div>

        {exportError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
            {exportError}
          </div>
        )}

        {mode === 'edit' ? (
          <textarea
            rows={22}
            value={manuscript}
            onChange={(e) => setManuscript(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 focus:bg-white p-5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/40 p-6 sm:p-8 space-y-6 max-h-[680px] overflow-y-auto">
            {previewBlocks.map((block) =>
              block.type === 'section' ? (
                <div key={block.id} className="space-y-2.5 pt-2 first:pt-0">
                  <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-200/80 pb-1.5">
                    {block.heading}
                  </h3>
                  {block.bodyLines.map((line, i) => (
                    <p
                      key={i}
                      className="text-sm text-slate-700 leading-relaxed whitespace-pre-line"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              ) : (
                <p
                  key={block.id}
                  className="text-sm text-slate-700 leading-relaxed whitespace-pre-line"
                >
                  {block.text}
                </p>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}