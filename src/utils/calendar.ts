import type { Lang, SessionItem, SpeakerItem } from '../types';

const DAY_DATES: Record<number, string> = {
  1: '20270823',
  2: '20270824',
  3: '20270825',
  4: '20270826',
  5: '20270827',
};

function parseTimeRange(timeStr: string): { start: string; end: string } {
  const matches = timeStr.match(/(\d{1,2}):(\d{2})/g) || [];
  const fmt = (hhmm: string) => {
    const [h, m] = hhmm.split(':');
    return `${h.padStart(2, '0')}${m}00`;
  };
  const start = matches[0] ? fmt(matches[0]) : '090000';
  const end = matches[1] ? fmt(matches[1]) : '100000';
  return { start, end };
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildVEvent(session: SessionItem, lang: Lang, speakers: SpeakerItem[]): string {
  const date = DAY_DATES[session.day] || '20270823';
  const { start, end } = parseTimeRange(session.time);
  const title = lang === 'tr' ? session.titleTr : session.titleEn;
  const desc = lang === 'tr' ? session.descTr : session.descEn;
  const speakerNames = session.speakerIds
    .map((id) => speakers.find((s) => s.id === id)?.name)
    .filter(Boolean)
    .join(', ');
  const fullDesc = speakerNames ? `${desc}\n\n${lang === 'tr' ? 'Konuşmacılar' : 'Speakers'}: ${speakerNames}` : desc;

  return [
    'BEGIN:VEVENT',
    `UID:${session.id}@kohacon27.cloud.run`,
    `DTSTAMP:20261230T000000Z`,
    `DTSTART;TZID=Europe/Istanbul:${date}T${start}`,
    `DTEND;TZID=Europe/Istanbul:${date}T${end}`,
    `SUMMARY:${escapeIcs(`KohaCon27: ${title}`)}`,
    `DESCRIPTION:${escapeIcs(fullDesc)}`,
    `LOCATION:${escapeIcs(`${session.hall}, Rami Kütüphanesi, İstanbul`)}`,
    'END:VEVENT',
  ].join('\r\n');
}

export function downloadSessionsIcs(
  list: SessionItem[],
  lang: Lang,
  speakers: SpeakerItem[],
  filename = 'kohacon27-schedule.ics'
): void {
  if (list.length === 0) return;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KohaCon27 Istanbul//Event PWA//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:KohaCon27 İstanbul',
    'X-WR-TIMEZONE:Europe/Istanbul',
    ...list.map((s) => buildVEvent(s, lang, speakers)),
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function getGoogleCalendarUrl(session: SessionItem, lang: Lang): string {
  const date = DAY_DATES[session.day] || '20270823';
  const { start, end } = parseTimeRange(session.time);
  const title = lang === 'tr' ? session.titleTr : session.titleEn;
  const desc = lang === 'tr' ? session.descTr : session.descEn;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `KohaCon27: ${title}`,
    dates: `${date}T${start}/${date}T${end}`,
    ctz: 'Europe/Istanbul',
    details: desc,
    location: `${session.hall}, Rami Kütüphanesi, İstanbul`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
