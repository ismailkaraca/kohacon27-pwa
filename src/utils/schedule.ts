import type { SessionItem } from '../types';

export const DAY_ISO_DATES: Record<number, string> = {
  1: '2027-08-23',
  2: '2027-08-24',
  3: '2027-08-25',
  4: '2027-08-26',
  5: '2027-08-27',
};

/** Parse "09:30 – 10:45" into minutes since midnight. */
export function parseSessionMinutes(timeStr: string): { start: number; end: number } | null {
  const matches = timeStr.match(/(\d{1,2}):(\d{2})/g);
  if (!matches || matches.length === 0) return null;
  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const start = toMin(matches[0]);
  const end = matches[1] ? toMin(matches[1]) : start + 60;
  return { start, end: end > start ? end : start + 60 };
}

/** Return Set of session IDs among favorites that overlap in time on the same day. */
export function findConflictingSessionIds(
  sessions: SessionItem[],
  favoriteIds: string[]
): Set<string> {
  const conflicts = new Set<string>();
  const favSessions = sessions.filter((s) => favoriteIds.includes(s.id));
  for (let i = 0; i < favSessions.length; i++) {
    const a = favSessions[i];
    const ra = parseSessionMinutes(a.time);
    if (!ra) continue;
    for (let j = i + 1; j < favSessions.length; j++) {
      const b = favSessions[j];
      if (a.day !== b.day) continue;
      const rb = parseSessionMinutes(b.time);
      if (!rb) continue;
      if (ra.start < rb.end && rb.start < ra.end) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return conflicts;
}

/** Current date/minutes in Europe/Istanbul timezone. */
export function getIstanbulNow(): { dateIso: string; minutes: number } {
  const now = new Date();
  const dateIso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return { dateIso, minutes: hour * 60 + minute };
}

/** Return favorite sessions starting within the next (0, windowMin] minutes in Istanbul time. */
export function getUpcomingFavoriteSessions(
  sessions: SessionItem[],
  favoriteIds: string[],
  windowMin = 10
): SessionItem[] {
  const { dateIso, minutes } = getIstanbulNow();
  return sessions.filter((s) => {
    if (!favoriteIds.includes(s.id)) return false;
    if (DAY_ISO_DATES[s.day] !== dateIso) return false;
    const range = parseSessionMinutes(s.time);
    if (!range) return false;
    const diff = range.start - minutes;
    return diff > 0 && diff <= windowMin;
  });
}
