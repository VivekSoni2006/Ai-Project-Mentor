import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Bell,
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
  Megaphone,
  User,
  Check,
  History
} from 'lucide-react';

import CustomSelect from '../components/CustomSelect';
import {
  getNoticeKey,
  getDismissedNoticeKeys,
  isNoticeDismissed,
  dismissNoticeKey,
  subscribeNoticeDismissals
} from '../utils/noticeStorage';


const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const TAGS = ['Deadline', 'Viva Notice', 'Report Guidelines', 'General'];

export default function NoticeboardPage({ user, onMarkNoticesRead }) {
  const isFaculty = user?.role === 'Faculty';
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const [showHistory, setShowHistory] = useState(false);
  const [dismissedKeys, setDismissedKeys] = useState(getDismissedNoticeKeys);

  // New notice form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('Deadline');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  useEffect(() => {
    setDismissedKeys(getDismissedNoticeKeys());
    return subscribeNoticeDismissals(() => {
      setDismissedKeys(getDismissedNoticeKeys());
    });
  }, []);

  const handleDismissNotice = (noticeItem, idx) => {
    const next = dismissNoticeKey(noticeItem, idx);
    setDismissedKeys(next);
  };

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/announcements`);
      const list = res.data || [];
      setAnnouncements(list);
      if (list.length > 0) {
        const maxTs = Math.max(...list.map(a => a.timestamp || 0), 0);
        if (maxTs > 0) {
          localStorage.setItem('last_seen_notice', String(maxTs));
        } else {
          localStorage.setItem('last_seen_notice', String(Date.now()));
        }
      }
      if (onMarkNoticesRead) {
        onMarkNoticesRead();
      }
    } catch (err) {
      console.error('Failed to load announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePostNotice = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setErrorMsg('Please provide both title and announcement details.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');
      setSuccessMsg('');

      const payload = {
        title: title.trim(),
        content: content.trim(),
        tag: tag,
        faculty_name: user?.username || user?.email || 'Faculty Committee'
      };

      await axios.post(`${API_BASE}/api/faculty/announcements`, payload);
      setSuccessMsg('Announcement successfully published to the cohort noticeboard!');
      setTitle('');
      setContent('');
      setTag('Deadline');

      // Refresh list
      fetchAnnouncements();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Failed to post announcement:', err);
      setErrorMsg(err.response?.data?.detail || 'Failed to post announcement. Check backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const getTagBadge = (t) => {
    const val = (t || 'General').toLowerCase();
    if (val.includes('deadline')) {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (val.includes('viva') || val.includes('schedule')) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    if (val.includes('report') || val.includes('guideline')) {
      return 'bg-blue-50 text-blue-700 border-blue-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const indexedNotices = useMemo(() => {
    return announcements.map((notice, idx) => ({
      ...notice,
      _idx: idx,
      _key: getNoticeKey(notice, idx)
    }));
  }, [announcements]);

  const historyNotices = useMemo(() => {
    return indexedNotices.filter((notice) =>
      isNoticeDismissed(notice, notice._idx, dismissedKeys)
    );
  }, [indexedNotices, dismissedKeys]);

  const filteredNotices = useMemo(() => {
    return indexedNotices
      .filter((notice) => !isNoticeDismissed(notice, notice._idx, dismissedKeys))
      .filter((notice) => {
        if (activeFilter === 'All') return true;
        return (notice.tag || '').toLowerCase() === activeFilter.toLowerCase();
      });
  }, [indexedNotices, dismissedKeys, activeFilter]);

  return (
    <div className="p-8 sm:p-12 max-w-6xl mx-auto space-y-8 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-xs font-black uppercase tracking-wider mb-2">
            <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Official Broadcasts
          </div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Noticeboard &amp; Deadlines
          </h1>
          <p className="text-base font-medium text-slate-500 dark:text-slate-400 mt-2">
            {isFaculty
              ? 'Publish academic deadlines, thesis formatting guidelines, and viva defense timetables.'
              : 'Official university project notices, defense schedules, and milestone deadlines.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer shrink-0 self-start sm:self-center ${
            showHistory
              ? 'bg-blue-600 text-white border-blue-600'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>{showHistory ? 'Back to Active Notices' : `Notice History (${historyNotices.length})`}</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-2xl font-bold text-sm flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded-2xl font-bold text-sm flex items-center gap-2.5 animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Faculty Posting Form */}
      {isFaculty && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-7 sm:p-9 shadow-xs space-y-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <Megaphone className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              Post New Announcement
            </h2>
          </div>

          <form onSubmit={handlePostNotice} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  Notice Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Final Thesis Hardcopy Submission Deadline..."
                  className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:border-blue-600 rounded-2xl text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                  Category Tag
                </label>
                <CustomSelect
                  value={tag}
                  onChange={setTag}
                  options={TAGS.map(t => ({
                    value: t,
                    label: t,
                    badge: t
                  }))}
                  placeholder="Select Tag"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                Announcement Content
              </label>
              <textarea
                rows={3}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Detailed instructions, formatting criteria, room allocations, or viva instructions..."
                className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:border-blue-600 rounded-2xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="py-3.5 px-6 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl shadow-lg shadow-blue-500/25 active:scale-[0.99] transition-all flex items-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Broadcasting...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 stroke-[2.5]" />
                    <span>Publish Announcement</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter Tabs (Active View Only) */}
      {!showHistory && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {['All', ...TAGS].map((t) => {
            const isSelected = activeFilter === t;
            return (
              <button
                key={t}
                onClick={() => setActiveFilter(t)}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      )}

      {/* Announcements or History Stream */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mt-3">Loading notices...</p>
          </div>
        ) : showHistory ? (
          historyNotices.length === 0 ? (
            <div className="p-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-3">
              <History className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-xl font-black text-slate-800 dark:text-slate-200">No notice history yet</h3>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Notices marked as Done will appear here in your notice history.
              </p>
            </div>
          ) : (
            historyNotices.map((notice) => (
              <div
                key={notice._key}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-7 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className={`px-3 py-1 rounded-full text-xs font-black border uppercase tracking-wider ${getTagBadge(notice.tag)}`}>
                      {notice.tag || 'General'}
                    </span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
                      {notice.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-500 whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{notice.created_at || 'Recent'}</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Done</span>
                    </span>
                  </div>
                </div>

                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {notice.content}
                </p>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 font-bold">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>Posted by: <strong className="text-slate-700 dark:text-slate-300">{notice.faculty_name || 'Academic Committee'}</strong></span>
                  </div>
                </div>
              </div>
            ))
          )
        ) : filteredNotices.length === 0 ? (
          <div className="p-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-3">
            <Bell className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto" />
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-200">No active announcements in this category</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Check back soon for new updates or view completed notices in Notice History.
            </p>
          </div>
        ) : (
          filteredNotices.map((notice) => (
            <div
              key={notice._key}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-7 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className={`px-3 py-1 rounded-full text-xs font-black border uppercase tracking-wider ${getTagBadge(notice.tag)}`}>
                    {notice.tag || 'General'}
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
                    {notice.title}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-500 whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{notice.created_at || 'Recent'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDismissNotice(notice, notice._idx)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Done</span>
                  </button>
                </div>
              </div>

              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {notice.content}
              </p>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 font-bold">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Posted by: <strong className="text-slate-700 dark:text-slate-300">{notice.faculty_name || 'Academic Committee'}</strong></span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}