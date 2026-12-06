import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  User,
  Megaphone,
  ChevronDown,
  Check,
  RotateCcw
} from 'lucide-react';


const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
const LOCAL_SLOTS_KEY = 'faculty_viva_schedule_slots_v1';

const REVIEW_ROUNDS = [
  'Review 1 (Scope)',
  'Review 2 (Mid-Sem)',
  'Final Viva'
];

function readLocalSlots() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_SLOTS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeLocalSlots(list) {
  try {
    localStorage.setItem(LOCAL_SLOTS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export default function VivaSchedulePage({ user }) {
  const [projects, setProjects] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [projectName, setProjectName] = useState('');
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);

  const [reviewRound, setReviewRound] = useState('Final Viva');
  const [roundMenuOpen, setRoundMenuOpen] = useState(false);

  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('10:00 AM – 10:20 AM');
  const [venueOrLink, setVenueOrLink] = useState('Lab 302 / Google Meet');
  const [panelNotes, setPanelNotes] = useState('');
  const [alsoPostNotice, setAlsoPostNotice] = useState(true);
  const [saving, setSaving] = useState(false);

  const [bookedConfirmation, setBookedConfirmation] = useState(null);
  const [statusBanner, setStatusBanner] = useState('');

  const projectDropdownRef = useRef(null);
  const roundDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        projectDropdownRef.current &&
        !projectDropdownRef.current.contains(e.target)
      ) {
        setProjectMenuOpen(false);
      }
      if (
        roundDropdownRef.current &&
        !roundDropdownRef.current.contains(e.target)
      ) {
        setRoundMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    const localSlots = readLocalSlots();

    try {
      const [bpRes, schedRes] = await Promise.all([
        axios.get(`${API_BASE}/api/faculty/blueprints`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/api/viva-schedule`).catch(() => null)
      ]);

      const bpList = Array.isArray(bpRes.data) ? bpRes.data : [];
      setProjects(bpList);
      if (bpList.length > 0 && !projectName) {
        setProjectName(bpList[0].project_details?.name || bpList[0].name || '');
      }

      if (schedRes && Array.isArray(schedRes.data)) {
        const apiSlots = schedRes.data;
        const merged = [...apiSlots];
        for (const ls of localSlots) {
          const exists = merged.some(
            (item) =>
              String(item.project_name || '').toLowerCase() ===
                String(ls.project_name || '').toLowerCase() &&
              String(item.review_round || '').toLowerCase() ===
                String(ls.review_round || '').toLowerCase()
          );
          if (!exists) merged.push(ls);
        }
        setSlots(merged);
      } else {
        setSlots(localSlots);
      }
    } finally {
      setLoading(false);
    }
  }, [projectName]);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const projectOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    projects.forEach((p, idx) => {
      const name = String(p.project_details?.name || p.name || `Project ${idx + 1}`).trim();
      const key = name.toLowerCase();
      if (name && !seen.has(key)) {
        seen.add(key);
        list.push(name);
      }
    });
    return list;
  }, [projects]);

  const handleSelectAnotherProject = () => {
    const scheduledNames = new Set(
      slots.map((s) => String(s.project_name || '').trim().toLowerCase())
    );
    const nextUnscheduled = projectOptions.find(
      (name) => !scheduledNames.has(name.toLowerCase())
    );
    const fallbackNext =
      projectOptions.find(
        (name) => name.toLowerCase() !== String(projectName || '').toLowerCase()
      ) || projectOptions[0] || '';

    setProjectName(nextUnscheduled || fallbackNext);
    setBookedConfirmation(null);
    setStatusBanner('');
    setPanelNotes('');
  };

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    if (!projectName.trim() || !date) return;
    setSaving(true);
    setStatusBanner('');

    const matchedProj = projects.find(
      (p) =>
        String(p.project_details?.name || p.name || '').toLowerCase() ===
        projectName.trim().toLowerCase()
    );
    const studentEmail = matchedProj?.user_email || '';
    const facultyName = user?.username || user?.name || 'Faculty Panel';

    const newSlot = {
      project_name: projectName.trim(),
      student_email: studentEmail,
      review_round: reviewRound,
      date,
      time_slot: timeSlot.trim(),
      venue_or_link: venueOrLink.trim(),
      panel_notes: panelNotes.trim(),
      faculty_name: facultyName,
      updated_at: 'Just now'
    };

    try {
      await axios.post(`${API_BASE}/api/faculty/viva-schedule`, newSlot);

      if (alsoPostNotice) {
        await axios
          .post(`${API_BASE}/api/faculty/announcements`, {
            title: `${reviewRound} Slot: ${projectName.trim()}`,
            content: `Scheduled on ${date} (${timeSlot.trim()}) at ${venueOrLink.trim()}.${
              panelNotes.trim() ? ` Note: ${panelNotes.trim()}` : ''
            }`,
            tag: 'Viva Schedule',
            faculty_name: facultyName
          })
          .catch(() => {});
      }

      await loadData();
      setBookedConfirmation({
        ...newSlot,
        noticePosted: alsoPostNotice,
        savedOffline: false
      });
    } catch {
      const updatedLocal = [
        newSlot,
        ...readLocalSlots().filter(
          (item) =>
            !(
              String(item.project_name || '').toLowerCase() ===
                newSlot.project_name.toLowerCase() &&
              String(item.review_round || '').toLowerCase() ===
                newSlot.review_round.toLowerCase()
            )
        )
      ];
      writeLocalSlots(updatedLocal);
      setSlots((prev) => [
        newSlot,
        ...prev.filter(
          (item) =>
            !(
              String(item.project_name || '').toLowerCase() ===
                newSlot.project_name.toLowerCase() &&
              String(item.review_round || '').toLowerCase() ===
                newSlot.review_round.toLowerCase()
            )
        )
      ]);
      setBookedConfirmation({
        ...newSlot,
        noticePosted: false,
        savedOffline: true
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlot = async (slot) => {
    try {
      await axios.delete(`${API_BASE}/api/faculty/viva-schedule`, {
        params: {
          project_name: slot.project_name,
          review_round: slot.review_round
        }
      });
    } catch {
      // also remove locally if needed
    }

    const updatedLocal = readLocalSlots().filter(
      (s) => !(s.project_name === slot.project_name && s.review_round === slot.review_round)
    );
    writeLocalSlots(updatedLocal);

    setSlots((prev) =>
      prev.filter(
        (s) => !(s.project_name === slot.project_name && s.review_round === slot.review_round)
      )
    );
    setStatusBanner(`Removed ${slot.review_round} slot for "${slot.project_name}".`);
  };

  return (
    <div className="min-h-screen w-full bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="w-full max-w-7xl mx-auto px-6 lg:px-10 py-8 space-y-6">
        {/* Header */}
        <header className="pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 border border-blue-200/80 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5" />
            <span>Examination Timetable</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-2">
            Viva Schedule &amp; Slots
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Assign review rounds, dates, time slots, and room or meeting links for student teams.
          </p>
        </header>

        {statusBanner && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Book Slot OR Post-Booking "Select Another Project" Flow */}
          {bookedConfirmation ? (
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 p-6 sm:p-7 shadow-2xs space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                    Slot Booked
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white pt-1">
                    {bookedConfirmation.project_name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {bookedConfirmation.review_round} • {bookedConfirmation.date} •{' '}
                    {bookedConfirmation.time_slot}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs space-y-1.5">
                <div>
                  <span className="font-extrabold text-slate-700 dark:text-slate-200">
                    Venue / Link:{' '}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {bookedConfirmation.venue_or_link || '—'}
                  </span>
                </div>
                {bookedConfirmation.panel_notes && (
                  <div>
                    <span className="font-extrabold text-slate-700 dark:text-slate-200">
                      Note:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {bookedConfirmation.panel_notes}
                    </span>
                  </div>
                )}
                {bookedConfirmation.noticePosted && (
                  <div className="text-emerald-700 dark:text-emerald-400 font-bold pt-1">
                    Published to Student Noticeboard.
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleSelectAnotherProject}
                  className="flex-1 py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Select Another Project &amp; Book Slot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBookedConfirmation(null)}
                  className="py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Edit Form</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleCreateSlot}
              className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xs space-y-4"
            >
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Assign Viva / Review Slot
              </h2>

              {/* Custom Student Project Dropdown */}
              <div ref={projectDropdownRef} className="relative">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Student Project
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setProjectMenuOpen((prev) => !prev);
                    setRoundMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 hover:bg-slate-100/70 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="truncate">{projectName || 'Select a project...'}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      projectMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {projectMenuOpen && (
                  <div className="mt-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl max-h-60 overflow-y-auto py-1 z-30">
                    {projectOptions.length === 0 ? (
                      <div className="px-3.5 py-2.5 text-xs text-slate-500">
                        No projects available.
                      </div>
                    ) : (
                      projectOptions.map((name) => {
                        const isSelected = projectName === name;
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => {
                              setProjectName(name);
                              setProjectMenuOpen(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-bold'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span className="truncate">{name}</span>
                            {isSelected && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Custom Review Round Dropdown */}
                <div ref={roundDropdownRef} className="relative">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Review Round
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRoundMenuOpen((prev) => !prev);
                      setProjectMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 hover:bg-slate-100/70 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="truncate">{reviewRound}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        roundMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {roundMenuOpen && (
                    <div className="mt-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 z-30">
                      {REVIEW_ROUNDS.map((round) => {
                        const isSelected = reviewRound === round;
                        return (
                          <button
                            key={round}
                            type="button"
                            onClick={() => {
                              setReviewRound(round);
                              setRoundMenuOpen(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-bold'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span className="truncate">{round}</span>
                            {isSelected && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Time Slot
                  </label>
                  <input
                    type="text"
                    required
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="10:00 AM – 10:20 AM"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Room / Meeting Link
                  </label>
                  <input
                    type="text"
                    value={venueOrLink}
                    onChange={(e) => setVenueOrLink(e.target.value)}
                    placeholder="Lab 302 / Meet link"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                  Instructions for Team
                </label>
                <input
                  type="text"
                  value={panelNotes}
                  onChange={(e) => setPanelNotes(e.target.value)}
                  placeholder="Bring printed 14-section report & live demo..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/90 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={alsoPostNotice}
                  onChange={(e) => setAlsoPostNotice(e.target.checked)}
                  className="w-4 h-4 accent-blue-600"
                />
                <Megaphone className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Also publish slot to Student Noticeboard</span>
              </label>

              <button
                type="submit"
                disabled={saving || !projectName.trim()}
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? 'Saving Slot...' : 'Save Viva Slot'}</span>
              </button>
            </form>
          )}

          {/* Right List: Scheduled Slots */}
          <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Scheduled Slots ({slots.length})
              </h2>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm font-semibold text-slate-500">
                Loading viva schedule...
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-10 text-center text-sm font-semibold text-slate-500">
                No viva slots scheduled yet. Use the form on the left to assign a slot.
              </div>
            ) : (
              <div className="space-y-3">
                {slots.map((slot, idx) => (
                  <div
                    key={`${slot.project_name}-${slot.review_round}-${idx}`}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                          {slot.review_round}
                        </span>
                        <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                          {slot.date}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {slot.project_name}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {slot.time_slot}
                        </span>
                        {slot.venue_or_link && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {slot.venue_or_link}
                          </span>
                        )}
                        {slot.student_email && (
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            {slot.student_email}
                          </span>
                        )}
                      </div>

                      {slot.panel_notes && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 pt-0.5">
                          Note: {slot.panel_notes}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteSlot(slot)}
                      aria-label="Delete slot"
                      className="self-end sm:self-center p-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}