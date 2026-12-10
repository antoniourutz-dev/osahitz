import type { UILang } from '../types/osasun';

export interface StudyReminderOptions {
  lang: UILang;
  targetDays: 2 | 3 | 5;
  hour?: number;
  minute?: number;
  startDate?: Date;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function formatIcsLocalDateTime(date: Date, hour: number, minute: number): string {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(hour)}${pad2(minute)}00`
  );
}

function byDayRule(targetDays: 2 | 3 | 5): string {
  if (targetDays === 2) return 'TU,TH';
  if (targetDays === 5) return 'MO,TU,WE,TH,FR';
  return 'MO,WE,FR';
}

/**
 * Generates an RFC 5545 compliant .ics calendar reminder for voluntary, user-controlled
 * Basque healthcare study sessions (no push permissions or tracking).
 */
export function buildStudyReminderIcs({
  lang,
  targetDays,
  hour = 19,
  minute = 30,
  startDate = new Date(),
}: StudyReminderOptions): string {
  const eu = lang === 'eu';
  const tomorrow = new Date(startDate.getTime() + 86400000);
  const dtStart = formatIcsLocalDateTime(tomorrow, hour, minute);
  const endHour = minute + 10 >= 60 ? (hour + 1) % 24 : hour;
  const endMinute = (minute + 10) % 60;
  const dtEnd = formatIcsLocalDateTime(tomorrow, endHour, endMinute);
  const dtStamp = new Date(startDate.getTime()).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const summary = eu
    ? 'Osahitz · 5-10 min osasun euskara praktikatzeko'
    : 'Osahitz · Pausa de 5-10 min de euskera sanitario';
  const description = eu
    ? 'Gaurko hitza eta errepaso espaziatua Osahitzen: https://osahitz.vercel.app/'
    : 'Palabra del día y repaso espaciado en Osahitz: https://osahitz.vercel.app/';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Osahitz//Study Reminder//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:osahitz-reminder-${targetDays}d@osahitz.vercel.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byDayRule(targetDays)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'URL:https://osahitz.vercel.app/',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n') + '\r\n';
}

export function downloadStudyReminderIcs(options: StudyReminderOptions): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const content = buildStudyReminderIcs(options);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `osahitz-recordatorio-${options.targetDays}d.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
