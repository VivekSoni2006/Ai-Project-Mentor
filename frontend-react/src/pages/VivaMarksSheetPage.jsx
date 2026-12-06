import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  Award,
  RefreshCw,
  Search,
  Trophy,
  Users,
  CheckCircle2,
  Download,
  ChevronDown,
  FileSpreadsheet,
  FileText
} from 'lucide-react';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

function getVerdictBadge(verdict = '') {
  const v = String(verdict).toLowerCase();
  if (v.includes('excellent')) {
    return 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
  }
  if (v.includes('satisfactory')) {
    return 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800';
  }
  return 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRtf(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\r?\n/g, '\\par ');
}

function buildRtfBlob(rows, avgScore) {
  const headerCells = [
    'Project',
    'Student Email',
    'Arch (10)',
    'Code (20)',
    'Slides (10)',
    'Q&A (10)',
    'Total',
    'Verdict',
    'Remarks'
  ];

  const colEnds = [3400, 5400, 6300, 7200, 8100, 9000, 10000, 11300, 14000];
  const cellBorder =
    '\\clbrdrl\\brdrw15\\brdrs\\clbrdrt\\brdrw15\\brdrs\\clbrdrr\\brdrw15\\brdrs\\clbrdrb\\brdrw15\\brdrs';
  const cellxDef = colEnds.map((pos) => `${cellBorder}\\cellx${pos}`).join('');

  const formatRow = (cells, isHeader = false) => {
    const boldPrefix = isHeader ? '\\b ' : '';
    const boldSuffix = isHeader ? '\\b0' : '';
    const cellBlocks = cells
      .map(
        (txt) =>
          `\\pard\\intbl\\qc ${boldPrefix}${escapeRtf(txt)}${boldSuffix}\\cell`
      )
      .join('');
    return `\\trowd\\trhdr\\trgaph120\\trleft0${cellxDef}${cellBlocks}\\row`;
  };

  const bodyRows = rows
    .map((r) =>
      formatRow([
        r.project_name || '-',
        r.student_email || '-',
        `${r.architecture_score ?? 0}`,
        `${r.code_execution_score ?? 0}`,
        `${r.presentation_score ?? 0}`,
        `${r.viva_qa_score ?? 0}`,
        `${r.total_score ?? 0} / 50`,
        r.verdict || '-',
        r.examiner_remarks || '-'
      ])
    )
    .join('\n');

  const rtfContent = [
    '{\\rtf1\\ansi\\deff0\\landscape',
    '{\\fonttbl{\\f0 Arial;}}',
    '\\f0\\fs28\\b Viva Marks Sheet (50-Point Evaluation Ledger)\\b0\\par',
    `\\fs20 Total Graded: ${rows.length} | Average Score: ${avgScore} / 50\\par\\par`,
    '\\fs18',
    formatRow(headerCells, true),
    bodyRows,
    '}'
  ].join('\n');

  return new Blob([rtfContent], { type: 'application/rtf' });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function openStructuredPdfPrintView(rows, avgScore) {
  const printWin = window.open('', '_blank', 'width=1024,height=768');
  if (!printWin) return;

  const tableRows = rows
    .map(
      (row, idx) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;">${idx + 1}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;font-weight:700;">${escapeHtml(
          row.project_name
        )}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(
          row.student_email
        )}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;">${escapeHtml(
          row.architecture_score ?? 0
        )}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;">${escapeHtml(
          row.code_execution_score ?? 0
        )}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;">${escapeHtml(
          row.presentation_score ?? 0
        )}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;">${escapeHtml(
          row.viva_qa_score ?? 0
        )}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;font-weight:800;color:#1d4ed8;">${escapeHtml(
          row.total_score ?? 0
        )} / 50</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;font-weight:700;">${escapeHtml(
          row.verdict || '-'
        )}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${escapeHtml(
          row.examiner_remarks || '-'
        )}</td>
      </tr>
    `
    )
    .join('');

  printWin.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Viva_Marks_Sheet</title>
        <style>
          @page { size: landscape; margin: 14mm; }
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 16px;
          }
          h1 { font-size: 20px; margin: 0 0 4px 0; }
          p { font-size: 12px; color: #475569; margin: 0 0 14px 0; }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11.5px;
            line-height: 1.4;
          }
          thead th {
            background: #eff6ff;
            color: #1e3a8a;
            padding: 9px 10px;
            border: 1px solid #94a3b8;
            text-align: left;
            font-size: 11px;
            text-transform: uppercase;
          }
          thead th.num { text-align: center; }
          tr { page-break-inside: avoid; }
        </style>
      </head>
      <body>
        <h1>Viva Marks Sheet (50-Point Evaluation Ledger)</h1>
        <p>Total Graded: <strong>${rows.length}</strong> &nbsp;|&nbsp; Average Score: <strong>${avgScore} / 50</strong></p>
        <table>
          <thead>
            <tr>
              <th class="num">#</th>
              <th>Project</th>
              <th>Student Email</th>
              <th class="num">Arch (10)</th>
              <th class="num">Code (20)</th>
              <th class="num">Slides (10)</th>
              <th class="num">Q&amp;A (10)</th>
              <th class="num">Total</th>
              <th>Verdict</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        <script>
          window.onload = function () {
            setTimeout(function () {
              window.print();
            }, 200);
          };
        </script>
      </body>
    </html>
  `);
  printWin.document.close();
}

export default function VivaMarksSheetPage() {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState('ALL');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const exportDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const fetchScores = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/api/faculty/viva-scores`);
      setScores(Array.isArray(res.data) ? res.data : []);
    } catch {
      setScores([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  const filteredScores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scores.filter((row) => {
      const pName = String(row.project_name || '').toLowerCase();
      const sEmail = String(row.student_email || '').toLowerCase();
      const v = String(row.verdict || '').toLowerCase();

      const matchesQuery = !q || pName.includes(q) || sEmail.includes(q);
      if (verdictFilter === 'EXCELLENT') return matchesQuery && v.includes('excellent');
      if (verdictFilter === 'SATISFACTORY') return matchesQuery && v.includes('satisfactory');
      if (verdictFilter === 'REEXAM') return matchesQuery && v.includes('re-exam');
      return matchesQuery;
    });
  }, [scores, searchQuery, verdictFilter]);

  const stats = useMemo(() => {
    const total = scores.length;
    if (total === 0) return { total: 0, avgScore: 0, honorsCount: 0 };
    const sum = scores.reduce((acc, s) => acc + Number(s.total_score || 0), 0);
    const honors = scores.filter((s) =>
      String(s.verdict || '').toLowerCase().includes('excellent')
    ).length;
    return {
      total,
      avgScore: (sum / total).toFixed(1),
      honorsCount: honors
    };
  }, [scores]);

  const handleExportFormat = (format) => {
    if (filteredScores.length === 0) return;
    setExportMenuOpen(false);

    const filteredSum = filteredScores.reduce(
      (acc, r) => acc + Number(r.total_score || 0),
      0
    );
    const filteredAvg = (filteredSum / filteredScores.length).toFixed(1);

    if (format === 'excel') {
      const tableHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office"
              xmlns:x="urn:schemas-microsoft-com:office:excel"
              xmlns="http://www.w3.org/TR/REC-html40">
          <head>
            <meta charset="utf-8" />
            <style>
              table { border-collapse: collapse; font-family: Calibri, Arial, sans-serif; }
              th { background-color: #dbeafe; font-weight: bold; padding: 10px 12px; border: 1px solid #64748b; }
              td { padding: 10px 12px; border: 1px solid #94a3b8; vertical-align: middle; mso-wrap-text: yes; white-space: normal; }
            </style>
          </head>
          <body>
            <table>
              <colgroup>
                <col width="340" />
                <col width="230" />
                <col width="95" />
                <col width="95" />
                <col width="100" />
                <col width="95" />
                <col width="105" />
                <col width="135" />
                <col width="360" />
              </colgroup>
              <thead>
                <tr height="36">
                  <th>Project</th>
                  <th>Student Email</th>
                  <th>Arch (10)</th>
                  <th>Code (20)</th>
                  <th>Slides (10)</th>
                  <th>Q&amp;A (10)</th>
                  <th>Total</th>
                  <th>Verdict</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                ${filteredScores
                  .map(
                    (row) => `
                  <tr height="96">
                    <td>${escapeHtml(row.project_name)}</td>
                    <td>${escapeHtml(row.student_email)}</td>
                    <td align="center">${escapeHtml(row.architecture_score ?? 0)}</td>
                    <td align="center">${escapeHtml(row.code_execution_score ?? 0)}</td>
                    <td align="center">${escapeHtml(row.presentation_score ?? 0)}</td>
                    <td align="center">${escapeHtml(row.viva_qa_score ?? 0)}</td>
                    <td align="center">${escapeHtml(row.total_score ?? 0)} / 50</td>
                    <td>${escapeHtml(row.verdict)}</td>
                    <td>${escapeHtml(row.examiner_remarks || '-')}</td>
                  </tr>
                `
                  )
                  .join('')}
                <tr height="38">
                  <td colspan="6"><strong>Average Score (${filteredScores.length} projects)</strong></td>
                  <td align="center"><strong>${filteredAvg} / 50</strong></td>
                  <td colspan="2"></td>
                </tr>
              </tbody>
            </table>
          </body>
        </html>
      `;
      const excelBlob = new Blob([tableHtml], {
        type: 'application/vnd.ms-excel;charset=utf-8;'
      });
      triggerDownload(excelBlob, 'Viva_Marks_Sheet.xls');
      return;
    }

    if (format === 'word') {
      const rtfBlob = buildRtfBlob(filteredScores, filteredAvg);
      triggerDownload(rtfBlob, 'Viva_Marks_Sheet.rtf');
      return;
    }

    if (format === 'pdf') {
      openStructuredPdfPrintView(filteredScores, filteredAvg);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              <span>Examination Records</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
              Viva Marks Sheet
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Consolidated 50-mark viva evaluation ledger with dimension breakdowns and verdicts.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={fetchScores}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </button>

            <div ref={exportDropdownRef} className="relative">
              <button
                type="button"
                disabled={filteredScores.length === 0}
                onClick={() => setExportMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Export in</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    exportMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {exportMenuOpen && filteredScores.length > 0 && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => handleExportFormat('excel')}
                    className="w-full px-4 py-2.5 text-left text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Excel (.xls)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportFormat('pdf')}
                    className="w-full px-4 py-2.5 text-left text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span>PDF (.pdf)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportFormat('word')}
                    className="w-full px-4 py-2.5 text-left text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>Word (.rtf)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Projects Graded
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {stats.total}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Average Viva Score
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {stats.avgScore} <span className="text-base font-bold text-slate-400">/ 50</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Honors (&ldquo;Excellent&rdquo;)
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {stats.honorsCount}
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Search & Filters */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search project or student email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'EXCELLENT', label: 'Excellent' },
              { id: 'SATISFACTORY', label: 'Satisfactory' },
              { id: 'REEXAM', label: 'Re-examination' }
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setVerdictFilter(chip.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  verdictFilter === chip.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>

        {/* Marks Table */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm font-semibold text-slate-500">
              Loading viva marks sheet...
            </div>
          ) : filteredScores.length === 0 ? (
            <div className="p-12 text-center text-sm font-semibold text-slate-500">
              No graded viva records found yet. Grade a project in Viva &amp; Defense Rubric first.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <th className="py-3.5 px-5">Project</th>
                    <th className="py-3.5 px-4 text-center">Arch (10)</th>
                    <th className="py-3.5 px-4 text-center">Code (20)</th>
                    <th className="py-3.5 px-4 text-center">Slides (10)</th>
                    <th className="py-3.5 px-4 text-center">Q&amp;A (10)</th>
                    <th className="py-3.5 px-4 text-center">Total</th>
                    <th className="py-3.5 px-5">Verdict</th>
                    <th className="py-3.5 px-5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredScores.map((row, idx) => (
                    <tr
                      key={`${row.project_name}-${idx}`}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-4 px-5">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {row.project_name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {row.student_email}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center font-bold tabular-nums">
                        {row.architecture_score}
                      </td>
                      <td className="py-4 px-4 text-center font-bold tabular-nums">
                        {row.code_execution_score}
                      </td>
                      <td className="py-4 px-4 text-center font-bold tabular-nums">
                        {row.presentation_score}
                      </td>
                      <td className="py-4 px-4 text-center font-bold tabular-nums">
                        {row.viva_qa_score}
                      </td>
                      <td className="py-4 px-4 text-center font-black text-blue-600 dark:text-blue-400 tabular-nums">
                        {row.total_score} / 50
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg ${getVerdictBadge(
                            row.verdict
                          )}`}
                        >
                          {row.verdict}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                        {row.examiner_remarks || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}