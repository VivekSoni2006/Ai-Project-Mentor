import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Lightbulb,
  Target,
  Cpu,
  Calendar,
  ShieldAlert,
  BookText,
  FileDown,
  FileType,
  GraduationCap,
  Layers,
  Rocket,
  CheckCircle2,
  HelpCircle,
  Award
} from 'lucide-react';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const LEVEL_QUESTIONS = {
  Beginner: [
    {
      id: 'q1',
      question: '1. What problem are you solving?',
      placeholder: 'Describe the main difficulty, frustration, or issue you want to fix...'
    },
    {
      id: 'q2',
      question: '2. What is your idea?',
      placeholder: 'Explain what your application or website will do to solve this...'
    },
    {
      id: 'q3',
      question: '3. What feature you want to implement?',
      placeholder: 'List 2 or 3 main buttons, pages, or features users will use...'
    },
    {
      id: 'q4',
      question: '4. What tech stack do you want to use? (Optional)',
      placeholder: 'e.g., React, Node.js/Express, MongoDB, Python/Flask, JWT, GitHub — or leave blank for AI to suggest...'
    }
  ],
  Intermediate: [
    {
      id: 'q1',
      question: '1. What is the problem and what solution are you planning?',
      placeholder: 'Detail the current bottleneck and how your platform proposes to solve it...'
    },
    {
      id: 'q2',
      question: '2. What core features you want to add?',
      placeholder: 'Detail the essential MVP features, workflows, or role-based interactions...'
    },
    {
      id: 'q3',
      question: '3. Who are your users?',
      placeholder: 'Identify the target audience (e.g., college students, admins, doctors, customers)...'
    },
    {
      id: 'q4',
      question: '4. What tech stack do you want to use? (Optional)',
      placeholder: 'e.g., React, Node.js/Express, MongoDB, Python/Flask, JWT, GitHub — or leave blank for AI to suggest...'
    }
  ],
  Advanced: [
    {
      id: 'q1',
      question: '1. What is your Problem Statement and system scope?',
      placeholder: 'State the engineering challenge, technical inefficiency, or research gap addressed...'
    },
    {
      id: 'q2',
      question: '2. What core features and architectural components will you implement?',
      placeholder: 'Specify key algorithmic workflows, data pipelines, and core functional features...'
    },
    {
      id: 'q3',
      question: '3. Who are your target users and how will they interact with the platform?',
      placeholder: 'Detail user roles, access requirements, and expected operational interactions...'
    },
    {
      id: 'q4',
      question: '4. What tech stack do you want to use? (Optional)',
      placeholder: 'e.g., React, Node.js/Express, MongoDB, Python/Flask, JWT, GitHub — or leave blank for AI to suggest...'
    }
  ]
};

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'that', 'this', 'to', 'for', 'of', 'and', 'or', 'in', 'on', 'with',
  'by', 'from', 'as', 'at', 'into', 'via', 'using', 'based', 'problem', 'want', 'build', 'create',
  'develop', 'system', 'application', 'platform', 'software', 'project', 'users', 'user', 'help',
  'helps', 'make', 'makes', 'we', 'our', 'i', 'my', 'it', 'be', 'are', 'will', 'can', 'how'
]);

function formatShortProjectTitle(rawTitle = '', fallbackIdea = '') {
  const cleaned = String(rawTitle || '')
    .split(/[:\-–—|]/)[0]
    .replace(/["'()[\]]/g, '')
    .trim();

  if (cleaned) {
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length <= 4) {
      return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    return words
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  const keywords = String(fallbackIdea || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));

  if (keywords.length >= 2) {
    return keywords
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  if (keywords.length === 1) {
    const word = keywords[0];
    return `${word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()} Hub`;
  }
  return 'Smart Capstone Hub';
}

function sanitizeMarkdownContent(rawText = '', tabId = '') {
  const cleanedLines = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return true;
      return !/^([-*•+]+|\d+[.)])$/.test(trimmed);
    })
    .map((line) => {
      const trimmed = line.trim();

      if (tabId === 'risk') {
        let updated = line;
        if (!trimmed.startsWith('**') && /^Risk\s*\d+/i.test(trimmed)) {
          const match = trimmed.match(/^(Risk\s*\d+(?:\s*\([^)]+\))?\s*:)(.*)$/i);
          if (match) {
            updated = `**${match[1].trim()}**${match[2] ? ` ${match[2].trim()}` : ''}`;
          }
        }
        updated = updated.replace(
          /(^|\s|[-•*]\s*)(Mitigation(?:\s+(?:Strategy|Plan|Steps|Action))?|Preventive\s+Action|Contingency(?:\s+Plan)?)\s*:/gi,
          (_, prefix, label) => `${prefix}**${label}:**`
        );
        return updated;
      }

      if (tabId === 'viva') {
        if (!trimmed.startsWith('**') && /^Question\s*\d+\s*:/i.test(trimmed)) {
          const match = trimmed.match(/^(Question\s*\d+\s*:)(.*)$/i);
          if (match) {
            return `**${match[1].trim()}** **${match[2].trim()}**`;
          }
        }
        if (!trimmed.startsWith('**') && /^(Examiner Focus|Model Defense Answer)\s*:/i.test(trimmed)) {
          const match = trimmed.match(/^(Examiner Focus|Model Defense Answer)\s*:(.*)$/i);
          if (match) {
            return `**${match[1]}:**${match[2] ? ` ${match[2].trim()}` : ''}`;
          }
        }
      }

      return line;
    });

  return cleanedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function extractPlainText(children) {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(extractPlainText).join('');
  }
  if (children && typeof children === 'object' && children.props) {
    return extractPlainText(children.props.children);
  }
  return '';
}

function renderBoldLeadIn(children) {
  const fullText = extractPlainText(children).trim();
  if (!fullText) return children;

  const riskMatch = fullText.match(/^(Risk\s*\d+(?:\s*\([^)]+\))?\s*:)(.*)$/i);
  if (riskMatch) {
    const rest = riskMatch[2] || '';
    const inlineMitigation = rest.match(
      /^(.*?)(\b(?:Mitigation(?:\s+(?:Strategy|Plan|Steps|Action))?|Preventive\s+Action|Contingency(?:\s+Plan)?)\s*:)(.*)$/i
    );
    if (inlineMitigation) {
      return (
        <>
          <strong className="font-extrabold text-slate-950 dark:text-white">{riskMatch[1]}</strong>
          <span className="text-slate-700 dark:text-slate-300">{inlineMitigation[1]}</span>
          <strong className="font-extrabold text-slate-950 dark:text-white">
            {inlineMitigation[2]}
          </strong>
          <span className="text-slate-700 dark:text-slate-300">{inlineMitigation[3]}</span>
        </>
      );
    }
    return (
      <>
        <strong className="font-extrabold text-slate-950 dark:text-white">{riskMatch[1]}</strong>
        <span className="text-slate-700 dark:text-slate-300">{rest}</span>
      </>
    );
  }

  const mitigationMatch = fullText.match(
    /^((?:Mitigation(?:\s+(?:Strategy|Plan|Steps|Action))?|Preventive\s+Action|Contingency(?:\s+Plan)?)\s*:)(.*)$/i
  );
  if (mitigationMatch) {
    return (
      <>
        <strong className="font-extrabold text-slate-950 dark:text-white">
          {mitigationMatch[1]}
        </strong>
        <span className="text-slate-700 dark:text-slate-300">{mitigationMatch[2]}</span>
      </>
    );
  }

  const qMatch = fullText.match(/^(Question\s*\d+\s*:)(.*)$/i);
  if (qMatch) {
    return (
      <>
        <strong className="font-extrabold text-blue-950 dark:text-blue-200">{qMatch[1]}</strong>
        <strong className="font-bold text-slate-900 dark:text-white">{qMatch[2]}</strong>
      </>
    );
  }

  const labelMatch = fullText.match(/^(Examiner Focus|Model Defense Answer)\s*:(.*)$/i);
  if (labelMatch) {
    return (
      <>
        <strong className="font-extrabold text-slate-950 dark:text-white">{labelMatch[1]}:</strong>
        <span className="text-slate-700 dark:text-slate-300">{labelMatch[2]}</span>
      </>
    );
  }

  return children;
}

export default function WorkspacePage({ user, selectedBlueprint }) {
  // screen: 1 = Initial Setup, 2 = Skill Questions, 3 = Generated Blueprint
  const [screen, setScreen] = useState(selectedBlueprint ? 3 : 1);

  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [durationMonths, setDurationMonths] = useState(3);
  const [rawIdea, setRawIdea] = useState('');
  const [level, setLevel] = useState('');

  // Stores answers to screen 2 questions
  const [answers, setAnswers] = useState({});

  const [loading, setLoading] = useState(false);
  const [enhancingIdea, setEnhancingIdea] = useState(false);
  const [enhancedSuccess, setEnhancedSuccess] = useState(false);
  const [generatingViva, setGeneratingViva] = useState(false);
  const [error, setError] = useState('');

  const [blueprint, setBlueprint] = useState(selectedBlueprint || null);
  const [activeTab, setActiveTab] = useState('idea');

  const resetToEmptyForm = () => {
    setName('');
    setDomain('');
    setDurationMonths(3);
    setRawIdea('');
    setLevel('');
    setAnswers({});
    setBlueprint(null);
    setError('');
    setEnhancedSuccess(false);
    setActiveTab('idea');
    setScreen(1);
    try {
      localStorage.removeItem('pendingProjectIdea');
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (selectedBlueprint) {
      setBlueprint(selectedBlueprint);
      setName(selectedBlueprint.project_details?.name || selectedBlueprint.name || '');
      setDomain(selectedBlueprint.project_details?.domain || '');
      setDurationMonths(selectedBlueprint.project_details?.duration_months || 3);
      setRawIdea(selectedBlueprint.project_details?.problem_statement || '');
      setError('');
      setScreen(3);
      setActiveTab('idea');
    } else {
      resetToEmptyForm();
    }
  }, [selectedBlueprint]);

  const levels = [
    {
      id: 'Beginner',
      title: 'Beginner',
      tag: 'Foundational',
      desc: 'Standard monolithic architectures, guided design patterns, and foundational tutorials.',
      icon: GraduationCap
    },
    {
      id: 'Intermediate',
      title: 'Intermediate',
      tag: 'Standard',
      desc: 'Modular microservices, asynchronous jobs, token security, and automated testing.',
      icon: Layers
    },
    {
      id: 'Advanced',
      title: 'Advanced',
      tag: 'Production-Grade',
      desc: 'Clean scalable architecture, structured pipelines, caching, and modular optimization.',
      icon: Rocket
    }
  ];

  const tabs = [
    { id: 'idea', label: '1. Idea Evaluation', icon: Lightbulb },
    { id: 'scope', label: '2. Project Scope', icon: Target },
    { id: 'tech', label: '3. Tech Stack', icon: Cpu },
    { id: 'planning', label: '4. Time Planning', icon: Calendar },
    { id: 'risk', label: '5. Risk Assessment', icon: ShieldAlert },
    { id: 'thesis', label: '6. Thesis Format', icon: BookText },
    { id: 'viva', label: '7. Viva Defense Q&A', icon: Award }
  ];

  const getEffectiveTechStack = () => {
    const q4Val = (answers.q4 || '').trim();
    if (q4Val) return q4Val;
    return '';
  };

  const handleEnhanceIdea = async () => {
    if (!rawIdea.trim() || enhancingIdea) return;
    setEnhancingIdea(true);
    setError('');
    try {
      const activeLevel = level || 'Intermediate';
      const res = await axios.post(`${API_BASE}/api/ai/enhance-idea`, {
        raw_idea: rawIdea.trim(),
        level: activeLevel,
        title_style: 'short_innovative',
        max_title_words: 4
      });
      if (res.data) {
        if (res.data.refined_problem_statement) {
          setRawIdea(res.data.refined_problem_statement);
        }
        if (res.data.suggested_title && (!name || name.trim() === '')) {
          setName(formatShortProjectTitle(res.data.suggested_title, rawIdea));
        }
        if (res.data.suggested_domain && (!domain || domain.trim() === '')) {
          setDomain(res.data.suggested_domain);
        }
        setEnhancedSuccess(true);
        setTimeout(() => setEnhancedSuccess(false), 4000);
      }
    } catch (err) {
      console.error('Enhance idea error:', err);
      setError('Could not enhance idea. Please check backend connection.');
    } finally {
      setEnhancingIdea(false);
    }
  };

  const handleGenerateViva = async () => {
    if (generatingViva || !blueprint) return;
    setGeneratingViva(true);
    setError('');
    try {
      const currentName = getProjectName();
      const currentDomain = blueprint.project_details?.domain || domain || 'Applied Engineering';
      const currentProblem = blueprint.project_details?.problem_statement || rawIdea || '';
      const currentStack = getEffectiveTechStack() || blueprint.technology_stack || '';

      const res = await axios.post(`${API_BASE}/api/ai/viva-prep`, {
        project_name: currentName,
        domain: currentDomain,
        problem: currentProblem,
        tech_stack: currentStack,
        strict_project_only: true
      });
      if (res.data?.viva_simulation) {
        setBlueprint((prev) => ({ ...prev, viva_simulation: res.data.viva_simulation }));
      }
    } catch (err) {
      console.error('Viva prep error:', err);
      setError('Could not generate viva simulation. Please check your backend connection.');
    } finally {
      setGeneratingViva(false);
    }
  };

  const handleGoToQuestions = (e) => {
    e.preventDefault();
    if (!level) {
      setError('Please select an Academic Level (Beginner, Intermediate, or Advanced) first.');
      return;
    }
    if (!rawIdea.trim()) {
      setError('Please provide a 2-3 line description of your project.');
      return;
    }
    setError('');
    setScreen(2);
  };

  const handleAnswerSelect = (questionId, optionValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionValue }));
  };

  const handleGenerateBlueprint = async () => {
    setError('');
    setLoading(true);

    const activeLevel = level || 'Intermediate';
    const preferredStack = getEffectiveTechStack();
    const currentQuestions = LEVEL_QUESTIONS[activeLevel] || LEVEL_QUESTIONS.Intermediate;
    const detailedAnswers = currentQuestions
      .map((q) => {
        const val = (answers[q.id] || '').trim();
        const fallback = q.id === 'q4' ? 'AI Recommended' : 'Not specified';
        return `${q.question}\nAnswer: ${val || fallback}`;
      })
      .join('\n\n');

    const stackDirective = preferredStack
      ? `\n\nPreferred Tech Stack (Use these exact tools/technologies unless invalid): ${preferredStack}`
      : '';

    const fullProblemStatement = `${rawIdea.trim()}\n\nDetailed Requirements:\n${detailedAnswers}${stackDirective}`;
    const resolvedTitle = name.trim()
      ? formatShortProjectTitle(name.trim(), rawIdea)
      : formatShortProjectTitle('', `${answers.q2 || ''} ${rawIdea}`);

    const payload = {
      name: resolvedTitle,
      domain: domain.trim() || 'Auto-Detect',
      duration_months: Number(durationMonths) || 3,
      problem_statement: fullProblemStatement,
      preferred_tech_stack: preferredStack || undefined,
      strict_tech_stack: Boolean(preferredStack),
      title_style: 'short_innovative',
      user_email: user?.email || 'student@university.edu'
    };

    try {
      const res = await axios.post(`${API_BASE}/api/generate-blueprint`, payload, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (res.data) {
        const cleanData = {
          ...res.data,
          name: formatShortProjectTitle(res.data.project_details?.name || res.data.name || resolvedTitle, rawIdea),
          project_details: {
            ...(res.data.project_details || {}),
            name: formatShortProjectTitle(res.data.project_details?.name || res.data.name || resolvedTitle, rawIdea)
          }
        };
        setName(cleanData.project_details.name);
        setBlueprint(cleanData);
        setScreen(3);
        setActiveTab('idea');
      }
    } catch (err) {
      console.error('Blueprint generation error:', err);
      setError(err.response?.data?.detail || 'Failed to generate blueprint. Check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const getProjectName = () => {
    const raw = blueprint?.project_details?.name || blueprint?.name || name || 'Project';
    return formatShortProjectTitle(raw, rawIdea);
  };

  const getContentForTab = (tabId) => {
    if (!blueprint) return '';
    let content = '';
    switch (tabId) {
      case 'idea':
        content = blueprint.idea_evaluation || '';
        break;
      case 'scope':
        content = blueprint.scope_definition || '';
        break;
      case 'tech':
        content = blueprint.technology_stack || '';
        break;
      case 'planning':
        content = blueprint.time_planning || blueprint.timeline_milestones || '';
        break;
      case 'risk':
        content = blueprint.risk_assessment || '';
        break;
      case 'thesis':
        content = blueprint.thesis_format || blueprint.documentation_plan || '';
        break;
      case 'viva':
        content = blueprint.viva_simulation || '';
        break;
      default:
        content = '';
    }
    if (typeof content === 'object' && content !== null) {
      content = JSON.stringify(content, null, 2);
    }
    return sanitizeMarkdownContent(String(content || ''), tabId);
  };

  return (
    <div className="p-6 sm:p-12 max-w-7xl mx-auto space-y-8 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-xs font-black uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4" />
            {screen === 3 && blueprint ? 'Project Blueprint View' : 'AI Project Creator'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            {screen === 3 && blueprint ? getProjectName() : 'Design Your Project Blueprint'}
          </h1>
          <p className="text-base font-medium text-slate-500 dark:text-slate-400 mt-1">
            {screen === 3 && blueprint
              ? `${blueprint.project_details?.domain || domain || 'Applied Engineering'} • ${blueprint.project_details?.duration_months || durationMonths || 3} Months Duration`
              : 'Let the AI multi-agent committee formulate your scope, architecture, and timeline.'}
          </p>
        </div>

        {/* Action Buttons: Visible only in Screen 3 */}
        {blueprint && screen === 3 && (
          <div className="flex items-center gap-2.5 shrink-0 flex-nowrap">
            <button
              onClick={resetToEmptyForm}
              className="px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-bold rounded-xl cursor-pointer transition-all whitespace-nowrap shadow-xs"
            >
              Start New Project
            </button>
            <a
              href={`${API_BASE}/api/export/pdf?project_name=${encodeURIComponent(getProjectName())}`}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 stroke-[2.5]" />
              <span>Export PDF</span>
            </a>
            <a
              href={`${API_BASE}/api/export/docx?project_name=${encodeURIComponent(getProjectName())}`}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-black rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap border border-slate-700"
            >
              <FileType className="w-4 h-4 stroke-[2.5]" />
              <span>Word Docx</span>
            </a>
          </div>
        )}
      </div>

      {/* 3-Step Breadcrumbs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs grid grid-cols-3 gap-2 text-center transition-colors">
        <div
          className={`p-3 rounded-xl flex items-center justify-center gap-3 transition-all ${
            screen === 1
              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-black border border-blue-200 dark:border-blue-900'
              : 'text-slate-500 dark:text-slate-400 font-bold'
          }`}
        >
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
              screen === 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }`}
          >
            1
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Step 1
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white">Basic Information</div>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl flex items-center justify-center gap-3 transition-all ${
            screen === 2
              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-black border border-blue-200 dark:border-blue-900'
              : 'text-slate-500 dark:text-slate-400 font-bold'
          }`}
        >
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
              screen === 2 ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }`}
          >
            2
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Step 2
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white">Skill Verification</div>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl flex items-center justify-center gap-3 transition-all ${
            screen === 3
              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-black border border-blue-200 dark:border-blue-900'
              : 'text-slate-500 dark:text-slate-400 font-bold'
          }`}
        >
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
              screen === 3 ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }`}
          >
            3
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Step 3
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white">
              Multi-Agent Blueprint
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-2xl font-bold text-sm flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
          {error}
        </div>
      )}

      {/* SCREEN 1: Academic Level, Metadata, and 2-3 Line Problem Statement */}
      {screen === 1 && (
        <form onSubmit={handleGoToQuestions} className="space-y-8">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8 transition-colors">
            <div>
              <label className="block text-lg font-black text-slate-900 dark:text-white tracking-tight mb-3">
                1. Select Academic Level
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {levels.map((lvl) => {
                  const Icon = lvl.icon;
                  const isSelected = level === lvl.id;
                  return (
                    <div
                      key={lvl.id}
                      onClick={() => {
                        setLevel(lvl.id);
                        if (error) setError('');
                      }}
                      className={`p-6 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/50 shadow-md shadow-blue-500/10'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                              isSelected
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Icon className="w-6 h-6 stroke-[2.2]" />
                          </div>
                          <span
                            className={`text-xs font-black uppercase px-2.5 py-1 rounded-md ${
                              isSelected
                                ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {lvl.tag}
                          </span>
                        </div>
                        <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">
                          {lvl.title}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                          {lvl.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                  Project Name (Optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., CarePulse AI"
                  className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    Domain (Optional)
                  </label>
                  <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                    AI Auto-Detects
                  </span>
                </div>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="Leave blank or type e.g., Healthcare, FinTech"
                  className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                  Project Duration (Months)
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-xl text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-lg font-black text-slate-900 dark:text-white tracking-tight">
                  2. Describe Your Project Problem &amp; Goal (in 2-3 lines)
                </label>
                {rawIdea.trim() && (
                  <button
                    type="button"
                    onClick={handleEnhanceIdea}
                    disabled={enhancingIdea}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-xs font-black transition-all cursor-pointer border border-blue-200 dark:border-blue-800"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${enhancingIdea ? 'animate-spin' : ''}`} />
                    <span>{enhancingIdea ? 'Polishing with AI...' : '✨ Enhance with AI'}</span>
                  </button>
                )}
              </div>

              {enhancedSuccess && (
                <div className="mb-3 p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs rounded-xl font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Idea enhanced with a short innovative title, structured scope, and domain!</span>
                </div>
              )}

              <textarea
                required
                rows={3}
                value={rawIdea}
                onChange={(e) => setRawIdea(e.target.value)}
                placeholder="Briefly state what problem your application solves and what a user will achieve with it."
                className="w-full p-5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-2xl text-base font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white font-black text-base rounded-2xl shadow-lg shadow-blue-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <span>Continue to Skill Check</span>
              <ArrowRight className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </form>
      )}

      {/* SCREEN 2: DEDICATED SKILL QUESTIONS SCREEN */}
      {screen === 2 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8 animate-in fade-in zoom-in-95 duration-150 transition-colors">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-6 flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-black uppercase tracking-wider mb-2">
                <HelpCircle className="w-4 h-4" />
                {level} Level Questions
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Project Architecture Alignment
              </h2>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
                Provide specific details about your project vision. These help the AI agents recommend appropriate tools and realistic timelines.
              </p>
            </div>
            <span className="text-xs font-black uppercase px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Level: {level}
            </span>
          </div>

          <div className="space-y-6">
            {(LEVEL_QUESTIONS[level] || LEVEL_QUESTIONS.Intermediate).map((q) => (
              <div
                key={q.id}
                className="p-6 bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-3"
              >
                <label className="block text-base font-black text-slate-900 dark:text-white">
                  {q.question}
                </label>
                <textarea
                  rows={3}
                  value={answers[q.id] || ''}
                  onChange={(e) => handleAnswerSelect(q.id, e.target.value)}
                  placeholder={q.placeholder}
                  className="w-full p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all resize-none"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setScreen(1)}
              className="w-full sm:w-auto px-6 py-3.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm rounded-xl cursor-pointer flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Setup</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateBlueprint}
              className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl shadow-lg shadow-blue-500/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Consulting 7 AI Council Agents...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Full AI Blueprint</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* SCREEN 3: TABBED BLUEPRINT DETAILS */}
      {screen === 3 && blueprint && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Navigation Tabs (7 Sections) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center p-3.5 sm:p-4 rounded-2xl transition-all cursor-pointer border-2 ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/30 scale-[1.02]'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50/50 dark:hover:bg-slate-800 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl mb-1.5 transition-colors ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-5 h-5 stroke-[2.4]" />
                  </div>
                  <span
                    className={`text-xs font-black text-center tracking-tight leading-snug ${
                      active ? 'text-white' : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {tab.label.replace(/^\d+\.\s*/, '')}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm min-h-[500px] transition-colors">
            <div className="flex items-center gap-3.5 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800 text-blue-600 dark:text-blue-400">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
                {React.createElement(tabs.find((t) => t.id === activeTab)?.icon || Lightbulb, {
                  className: 'w-7 h-7 stroke-[2.5]'
                })}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                {tabs.find((t) => t.id === activeTab)?.label}
              </h2>
            </div>

            {/* Special Interactive View for Tab 7: Viva Defense Q&A */}
            {activeTab === 'viva' && !blueprint.viva_simulation ? (
              <div className="text-center py-16 px-6 bg-slate-50/60 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 max-w-2xl mx-auto space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-xs">
                  <Award className="w-7 h-7 stroke-[2.5]" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Simulate University Viva Defense
                </h3>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                  Generate 5 targeted viva questions specifically about <strong>{getProjectName()}</strong>, along with examiner intent and accurate answers based on your project.
                </p>
                <button
                  type="button"
                  disabled={generatingViva}
                  onClick={handleGenerateViva}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl shadow-md shadow-blue-500/20 transition-all cursor-pointer inline-flex items-center gap-2"
                >
                  <Sparkles className={`w-4 h-4 ${generatingViva ? 'animate-spin' : ''}`} />
                  <span>
                    {generatingViva
                      ? 'Simulating Viva Defense...'
                      : 'Generate 5 Viva Defense Questions'}
                  </span>
                </button>
              </div>
            ) : getContentForTab(activeTab) ? (
              <div className="bg-slate-50/70 dark:bg-slate-950/60 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-base leading-relaxed">
                <ReactMarkdown
                  components={{
                    p: ({ node, children, ...props }) => (
                      <p
                        className="mb-4 text-slate-700 dark:text-slate-300 leading-relaxed font-normal"
                        {...props}
                      >
                        {renderBoldLeadIn(children)}
                      </p>
                    ),
                    strong: ({ node, ...props }) => (
                      <strong
                        className="font-extrabold text-slate-950 dark:text-white inline"
                        {...props}
                      />
                    ),
                    ul: ({ node, ...props }) => (
                      <ul className="list-disc list-outside space-y-2.5 mb-5 ml-5" {...props} />
                    ),
                    ol: ({ node, ...props }) => (
                      <ol className="list-decimal list-outside space-y-2.5 mb-5 ml-5" {...props} />
                    ),
                    li: ({ node, children, ...props }) => {
                      const textContent = extractPlainText(children).trim();
                      if (!textContent) return null;
                      return (
                        <li
                          className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed"
                          {...props}
                        >
                          {renderBoldLeadIn(children)}
                        </li>
                      );
                    },
                    code: ({ node, inline, className, children, ...props }) => {
                      const match = /language-(\w+)/.exec(className || '');
                      if (!inline && match) {
                        return (
                          <pre className="my-4 rounded-xl overflow-x-auto border border-slate-800 bg-slate-900 text-slate-100 p-4 font-mono text-sm leading-relaxed">
                            <code className={className} {...props}>
                              {children}
                            </code>
                          </pre>
                        );
                      }
                      return (
                        <code
                          className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-1.5 py-0.5 rounded font-mono text-xs font-semibold"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    },
                    pre: ({ node, children, ...props }) => <>{children}</>
                  }}
                >
                  {getContentForTab(activeTab)}
                </ReactMarkdown>
              </div>
            ) : (
              <div className="text-center py-20 text-slate-400 dark:text-slate-500 font-bold text-base">
                No content generated for this section. Please regenerate by clicking "Start New Project" above.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}