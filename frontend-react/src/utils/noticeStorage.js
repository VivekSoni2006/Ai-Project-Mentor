const STORAGE_KEY = 'dismissedNotices';
const EVENT_NAME = 'notices-updated';

function normalize(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function getNoticeKeys(notice, idx = 0) {
  if (!notice) return [`notice-${idx}`];
  if (typeof notice === 'string') {
    const n = normalize(notice);
    return n ? [n] : [`notice-${idx}`];
  }

  const keys = [];
  const rawId = notice.id ?? notice._id ?? notice.notice_id;
  if (rawId !== undefined && rawId !== null && String(rawId).trim() !== '') {
    keys.push(`id:${normalize(rawId)}`);
    keys.push(normalize(rawId));
  }

  const rawTitle = normalize(notice.title);
  if (rawTitle) {
    keys.push(`title:${rawTitle}`);
  }

  const rawContent = normalize(notice.content);
  if (rawContent) {
    keys.push(`content:${rawContent}`);
  }

  if (keys.length === 0) {
    keys.push(`idx:${idx}`);
  }

  return Array.from(new Set(keys));
}

export function getNoticeKey(notice, idx = 0) {
  const keys = getNoticeKeys(notice, idx);
  return keys[0] || `notice-${idx}`;
}

export function getDismissedNoticeKeys() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.map(normalize).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function isNoticeDismissed(notice, idx = 0, dismissedList = null) {
  const dismissed = new Set(
    Array.isArray(dismissedList) ? dismissedList.map(normalize) : getDismissedNoticeKeys()
  );
  const keys = getNoticeKeys(notice, idx);
  return keys.some((k) => dismissed.has(normalize(k)));
}

export function dismissNoticeKey(noticeOrKey, idx = 0) {
  const current = new Set(getDismissedNoticeKeys());
  const incoming =
    typeof noticeOrKey === 'object' && noticeOrKey !== null
      ? getNoticeKeys(noticeOrKey, idx)
      : [normalize(noticeOrKey)];

  incoming.forEach((k) => {
    if (k) current.add(normalize(k));
  });

  const next = Array.from(current);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new Event(EVENT_NAME));
  return next;
}

export function subscribeNoticeDismissals(callback) {
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(EVENT_NAME, callback);
    window.removeEventListener('storage', callback);
  };
}