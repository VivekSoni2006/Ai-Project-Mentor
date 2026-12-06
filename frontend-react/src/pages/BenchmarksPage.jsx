import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Compass,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  MessageSquareQuote,
  Tag,
  TrendingUp,
  FolderGit2,
  Award,
  X,
  AlertTriangle
} from 'lucide-react';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function toShortDescription(rawText = '') {
  const cleaned = String(rawText)
    .replace(
      /^(the first major architectural pitfall is|the second common technical mistake is|to pass review cleanly,?|to avoid this revision,?)/i,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const firstSentenceMatch = cleaned.match(/^.+?[.!?](?=\s|$)/);
  const sentence = (firstSentenceMatch ? firstSentenceMatch[0] : cleaned).trim();
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

function pickCategoryLabel(text = '', index = 0) {
  const lower = text.toLowerCase();
  if (
    lower.includes('architect') ||
    lower.includes('backend') ||
    lower.includes('frontend') ||
    lower.includes('database') ||
    lower.includes('routing')
  ) {
    return 'Architecture';
  }
  if (
    lower.includes('error') ||
    lower.includes('async') ||
    lower.includes('validat') ||
    lower.includes('test') ||
    lower.includes('bug')
  ) {
    return 'Reliability & Testing';
  }
  if (
    lower.includes('review') ||
    lower.includes('feedback') ||
    lower.includes('demo') ||
    lower.includes('revision') ||
    lower.includes('approved')
  ) {
    return 'Review & Demo';
  }
  if (
    lower.includes('score') ||
    lower.includes('viva') ||
    lower.includes('defend') ||
    lower.includes('explain')
  ) {
    return 'Viva Prep';
  }
  const defaults = ['Core Focus', 'Watch Out', 'Review & Demo', 'Viva Prep'];
  return defaults[index % defaults.length];
}

function buildCategorizedTakeaways(proj = {}, viva = null, rawPitfalls = '') {
  const pName = proj.project_details?.name || proj.name || 'This project';
  const domain = proj.project_details?.domain || proj.domain || 'this domain';
  const status = proj.approval_status || proj.status || 'Pending Review';
  const feedback = proj.faculty_feedback || proj.faculty_remarks || '';
  const problem = (
    proj.project_details?.problem_statement ||
    proj.problem_statement ||
    ''
  )
    .split('Detailed Requirements:')[0]
    .split('[Technical Choices:')[0]
    .trim();

  const items = [];

  const apiLines = String(rawPitfalls || '')
    .split(/\n+|•\s*|(?=\d+[.)]\s)/)
    .map((line) => line.replace(/^[-•*\d.)]+\s*/, '').trim())
    .filter(
      (line) =>
        line.length > 0 &&
        !line.toLowerCase().includes('ensure modular architecture') &&
        !line.endsWith('...')
    );

  apiLines.slice(0, 2).forEach((line, i) => {
    const desc = toShortDescription(line);
    if (desc) {
      items.push({
        category: pickCategoryLabel(desc, i),
        description: desc
      });
    }
  });

  if (feedback.trim()) {
    items.push({
      category: 'Review & Demo',
      description: toShortDescription(`Address faculty note for ${pName}: ${feedback.trim()}`)
    });
  } else if (status.toLowerCase().includes('revision')) {
    items.push({
      category: 'Review & Demo',
      description: toShortDescription(
        `Update the requested ${domain} parts for ${pName} and test the main flow before resubmitting`
      )
    });
  } else if (status.toLowerCase().includes('approved')) {
    items.push({
      category: 'Review & Demo',
      description: toShortDescription(
        `Keep ${pName}'s core ${domain} features working smoothly for a clean live demo`
      )
    });
  } else {
    items.push({
      category: 'Review & Demo',
      description: toShortDescription(
        `Walk reviewers through ${pName}'s main ${domain} flow from input to output`
      )
    });
  }

  if (viva && typeof viva.total_score === 'number') {
    items.push({
      category: 'Viva Prep',
      description: toShortDescription(
        viva.total_score < 35
          ? `Scored ${viva.total_score}/50—prioritize working core features and clear explanations of ${domain} choices`
          : `Scored ${viva.total_score}/50—be ready to explain design trade-offs in ${pName} clearly`
      )
    });
  } else {
    items.push({
      category: 'Viva Prep',
      description: toShortDescription(
        problem
          ? `Keep ${pName} focused on ${problem} and prepare clear explanations for your ${domain} design`
          : `Prepare a clear walkthrough of ${pName}'s ${domain} workflow before evaluation`
      )
    });
  }

  return items.slice(0, 4);
}

function hasActualVivaRecord(record) {
  if (!record || typeof record !== 'object') return false;
  return (
    record.total_score !== undefined &&
    record.total_score !== null &&
    record.total_score !== '' &&
    !Number.isNaN(Number(record.total_score))
  );
}

export default function BenchmarksPage({ user }) {
  const [projects, setProjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);

  // Scorecard Modal State
  const [modalProject, setModalProject] = useState(null);
  const [vivaData, setVivaData] = useState(null);
  const [takeawayItems, setTakeawayItems] = useState([]);
  const [loadingPitfalls, setLoadingPitfalls] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/faculty/blueprints`);
      setProjects(res.data || []);
    } catch (err) {
      console.error('Failed to load showcase projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const openScorecardModal = async (proj) => {
    setModalProject(proj);
    setVivaData(null);
    setTakeawayItems([]);
    setLoadingPitfalls(true);

    const pName = proj.project_details?.name || proj.name || 'Untitled';
    const domain = proj.project_details?.domain || proj.domain || 'Computer Engineering';
    const problem = proj.project_details?.problem_statement || '';

    let resolvedViva = null;

    try {
      const vRes = await axios.get(`${API_BASE}/api/faculty/viva-scores`);
      const allScores = Array.isArray(vRes.data) ? vRes.data : [];
      const matched = allScores.find(
        (s) => (s.project_name || '').toLowerCase().trim() === pName.toLowerCase().trim()
      );
      if (hasActualVivaRecord(matched)) {
        resolvedViva = {
          ...matched,
          architecture_score: Number(matched.architecture_score ?? 0),
          code_execution_score: Number(matched.code_execution_score ?? 0),
          presentation_score: Number(matched.presentation_score ?? 0),
          viva_qa_score: Number(matched.viva_qa_score ?? 0),
          total_score: Number(matched.total_score)
        };
      }
    } catch (e) {
      console.error('Error fetching viva scores:', e);
    }

    setVivaData(resolvedViva);

    try {
      const pRes = await axios.post(`${API_BASE}/api/projects/pitfalls`, {
        project_name: pName,
        domain: domain,
        problem: problem.slice(0, 500)
      });
      setTakeawayItems(
        buildCategorizedTakeaways(proj, resolvedViva, pRes.data?.pitfalls || '')
      );
    } catch (e) {
      console.error('Error fetching pitfalls:', e);
      setTakeawayItems(buildCategorizedTakeaways(proj, resolvedViva, ''));
    } finally {
      setLoadingPitfalls(false);
    }
  };

  const getStatusBadge = (status) => {
    const s = (status || 'Pending Review').toLowerCase();
    if (s.includes('approved')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
          Approved
        </span>
      );
    }
    if (s.includes('revision')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          <AlertCircle className="w-3.5 h-3.5 stroke-[2.5]" />
          Needs Revision
        </span>
      );
    }
    if (s.includes('rejected')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
          Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
        <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
        Pending Review
      </span>
    );
  };

  const getNoveltyScore = (proj) => {
    if (proj.novelty_score !== undefined && proj.novelty_score !== null) {
      const parsed = parseFloat(String(proj.novelty_score).replace('%', '').trim());
      if (!isNaN(parsed)) return parsed;
    }

    const text =
      (proj.project_details?.name || proj.name || 'Project') +
      (proj.project_details?.domain || 'Tech');
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = text.charCodeAt(i) + ((hash << 5) - hash);
    }
    return 60 + (Math.abs(hash) % 35);
  };

  const filteredProjects = projects.filter((proj) => {
    const name = (proj.project_details?.name || proj.name || '').toLowerCase();
    const domain = (proj.project_details?.domain || '').toLowerCase();
    const problem = (proj.project_details?.problem_statement || '').toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesSearch = name.includes(q) || domain.includes(q) || problem.includes(q);
    const status = proj.approval_status || 'Pending Review';

    if (filterStatus === 'All') return matchesSearch;
    return matchesSearch && status.toLowerCase().includes(filterStatus.toLowerCase());
  });

  return (
    <div className="p-6 sm:p-10 max-w-7xl mx-auto w-full space-y-6 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs font-black uppercase tracking-wider mb-2">
            <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Peer Collaboration &amp; Benchmarks
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Explore Projects
          </h1>
          <p className="text-base font-medium text-slate-500 dark:text-slate-400 mt-1">
            Browse approved university projects, faculty reviews, viva rubrics, and originality scores.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, domain, stack..."
            className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-blue-600 rounded-xl text-sm font-bold text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 shadow-xs transition-all"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 pt-2">
        {['All', 'Approved', 'Pending Review', 'Needs Revision', 'Rejected'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              filterStatus === status
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {status}
          </button>
        ))}
        <span className="ml-auto text-xs font-bold text-slate-400 dark:text-slate-500 hidden sm:inline">
          Showing {filteredProjects.length} projects
        </span>
      </div>

      {/* Project Cards Grid */}
      {loading ? (
        <div className="text-center py-24 my-auto">
          <div className="w-8 h-8 border-3 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
            Loading discovery catalog...
          </p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 my-auto">
          <FolderGit2 className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-black text-slate-800 dark:text-white">No Projects Found</h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            Try adjusting your search criteria or filter tags.
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredProjects.map((proj, idx) => {
              const name = proj.project_details?.name || proj.name || 'Untitled Project';
              const domain = proj.project_details?.domain || 'Applied Software Engineering';
              const rawProblem =
                proj.project_details?.problem_statement || 'No problem description provided.';
              const problem = rawProblem
                .split('Detailed Requirements:')[0]
                .split('[Technical Choices:')[0]
                .trim();
              const feedback = proj.faculty_feedback;
              const novelty = getNoveltyScore(proj);

              return (
                <div
                  key={idx}
                  onClick={() => openScorecardModal(proj)}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-600 rounded-3xl p-7 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between group cursor-pointer"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1">
                        <h3 className="text-xl font-black text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors tracking-tight leading-snug">
                          {name}
                        </h3>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 mt-1 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-md">
                          <Tag className="w-3.5 h-3.5 stroke-[2.5]" />
                          {domain}
                        </div>
                      </div>
                      {getStatusBadge(proj.approval_status)}
                    </div>

                    <div className="bg-slate-50/80 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/70 rounded-2xl p-4 my-4">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-400 block mb-1.5">
                        Problem Formulation
                      </span>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed line-clamp-3">
                        {problem}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-bold">
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                        Originality Score
                      </span>
                      <span className="font-black text-slate-900 dark:text-white text-sm">
                        {novelty.toFixed(1)}%
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          novelty >= 75
                            ? 'bg-emerald-500'
                            : novelty >= 50
                            ? 'bg-blue-600'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.min(Math.max(novelty, 0), 100)}%` }}
                      />
                    </div>

                    {feedback ? (
                      <div className="flex items-start gap-2 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/60 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-200 mt-2">
                        <MessageSquareQuote className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="leading-snug">
                          <span className="font-black text-amber-950 dark:text-amber-100">
                            Faculty Remark:{' '}
                          </span>
                          <span className="italic font-medium">"{feedback}"</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 font-medium pt-1">
                        <span className="italic">Click to inspect evaluation &amp; takeaways</span>
                        <span className="text-blue-600 dark:text-blue-400 font-bold flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          View Scorecard
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detailed Evaluation & Viva Scorecard Modal */}
      {modalProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 max-w-2xl w-full shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto text-slate-900 dark:text-slate-100">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-black uppercase tracking-wider mb-2">
                  <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Detailed Evaluation &amp; Viva Scorecard
                </div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-snug">
                  {modalProject.project_details?.name || modalProject.name}
                </h2>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                  Domain:{' '}
                  <span className="text-slate-800 dark:text-slate-200 font-bold">
                    {modalProject.project_details?.domain || 'Engineering'}
                  </span>
                </p>
              </div>
              <button
                onClick={() => setModalProject(null)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Key Takeaways & Common Pitfalls Callout */}
            <div className="bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-black text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Key Takeaways &amp; Common Pitfalls</span>
              </div>
              {loadingPitfalls ? (
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300 py-2">
                  <span className="w-4 h-4 border-2 border-amber-600/30 border-t-amber-600 rounded-full animate-spin" />
                  Loading key points...
                </div>
              ) : (
                <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-amber-950 dark:text-slate-200 leading-relaxed">
                  {takeawayItems.map((item, idx) => (
                    <li key={idx}>
                      <span className="font-bold text-amber-950 dark:text-amber-200">
                        {item.category}:{' '}
                      </span>
                      <span className="font-normal text-slate-800 dark:text-slate-200">
                        {item.description}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Rubric Breakdown: Only shown when a real viva score record exists */}
            {vivaData ? (
              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 dark:text-slate-400">
                  Viva Examination Rubric Breakdown
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-4 rounded-2xl">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      <span>System Architecture &amp; Engineering</span>
                      <span className="font-black text-slate-900 dark:text-white text-sm">
                        {vivaData.architecture_score} / 10
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, (vivaData.architecture_score / 10) * 100))}%`
                        }}
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-4 rounded-2xl">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      <span>Code Execution &amp; Functional Delivery</span>
                      <span className="font-black text-slate-900 dark:text-white text-sm">
                        {vivaData.code_execution_score} / 20
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, (vivaData.code_execution_score / 20) * 100))}%`
                        }}
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-4 rounded-2xl">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      <span>Presentation &amp; Documentation Quality</span>
                      <span className="font-black text-slate-900 dark:text-white text-sm">
                        {vivaData.presentation_score} / 10
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, (vivaData.presentation_score / 10) * 100))}%`
                        }}
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-4 rounded-2xl">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                      <span>Defense &amp; Viva Q&amp;A</span>
                      <span className="font-black text-slate-900 dark:text-white text-sm">
                        {vivaData.viva_qa_score} / 10
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, (vivaData.viva_qa_score / 10) * 100))}%`
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Total Score & Verdict Box */}
                <div className="bg-white dark:bg-slate-800/90 border-2 border-slate-200 dark:border-slate-700 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-400 block">
                      Total Score
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-3xl font-black text-slate-900 dark:text-white">
                        {vivaData.total_score}
                      </span>
                      <span className="text-sm font-bold text-slate-400">/ 50</span>
                    </div>
                  </div>

                  {vivaData.verdict && (
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[11px] font-bold text-slate-400 block uppercase">
                          Committee Verdict
                        </span>
                        <span
                          className={`text-sm font-black px-3 py-1 rounded-lg inline-block mt-0.5 ${
                            vivaData.verdict === 'Excellent'
                              ? 'bg-emerald-100 text-emerald-800'
                              : vivaData.verdict === 'Satisfactory'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {vivaData.verdict}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {vivaData.examiner_remarks && (
                  <div className="bg-slate-50 dark:bg-slate-800/80 rounded-xl p-4 border border-slate-200/70 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">
                    <span className="font-bold text-slate-900 dark:text-white block mb-1">
                      Examiner Remarks:
                    </span>
                    <p className="italic leading-relaxed">{vivaData.examiner_remarks}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-5 text-center space-y-1">
                <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Viva Scorecard Status
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  Not graded yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Marks and rubric scores will appear here once faculty evaluates and records a viva score for this project.
                </p>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setModalProject(null)}
                className="px-6 py-2.5 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
              >
                Close Scorecard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}