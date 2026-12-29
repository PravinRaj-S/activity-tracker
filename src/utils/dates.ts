import type { RepeatRule } from '../types/activity';

const pad = (n: number): string => String(n).padStart(2, '0');

/** Format a Date object into local "YYYY-MM-DDTHH:mm" for storage & datetime-local input. */
export function toLocalDateTimeString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/** Format a Date object into local "YYYY-MM-DD". */
export function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Safely parse a local "YYYY-MM-DDTHH:mm" string into a Date in the user's local timezone. */
export function parseLocalDateTime(value: string): Date {
  const [datePart, timePart = '09:00'] = value.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  return new Date(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0, 0);
}

/** Return the local date key "YYYY-MM-DD" from a local datetime string. */
export function getDateKey(value: string): string {
  return value.slice(0, 10);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

/** Calculate the next occurrence for a repeating activity. */
export function getNextOccurrence(dueAt: string, repeat: RepeatRule): string | null {
  if (repeat === 'none') return null;

  const base = parseLocalDateTime(dueAt);
  const next = new Date(base.getTime());

  switch (repeat) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekdays': {
      do {
        next.setDate(next.getDate() + 1);
      } while (next.getDay() === 0 || next.getDay() === 6);
      break;
    }
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    default:
      return null;
  }

  return toLocalDateTimeString(next);
}

export function formatTime(value: string): string {
  const date = parseLocalDateTime(value);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatHeaderDate(date: Date): { weekday: string; dateLabel: string } {
  const weekday = date.toLocaleDateString([], { weekday: 'long' });
  const dateLabel = date.toLocaleDateString([], { month: 'long', day: 'numeric' });
  return { weekday, dateLabel };
}

export function formatRelativeDay(dateKey: string, now: Date = new Date()): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  const today = startOfDay(now);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';

  return target.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDueShort(value: string, now: Date = new Date()): string {
  const date = parseLocalDateTime(value);
  const dateKey = toLocalDateKey(date);
  const timeStr = formatTime(value);

  if (isSameDay(date, now)) {
    return timeStr;
  }
  return `${formatRelativeDay(dateKey, now)} · ${timeStr}`;
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getReminderLabel(minutesBefore: number | null): string | null {
  if (minutesBefore === null) return null;
  if (minutesBefore === 0) return 'At time';
  if (minutesBefore < 60) return `${minutesBefore}m before`;
  return `${minutesBefore / 60}h before`;
}

/** Generate a default upcoming rounded time string for new activities. */
export function getDefaultDueAt(): string {
  const now = new Date();
  const rounded = new Date(now.getTime());
  rounded.setSeconds(0, 0);
  const mins = rounded.getMinutes();
  const nextQuarter = Math.ceil((mins + 15) / 15) * 15;
  rounded.setMinutes(nextQuarter);
  return toLocalDateTimeString(rounded);
}

export function getUpcomingDays(count = 7, now: Date = new Date()): Date[] {
  const start = startOfDay(now);
  return Array.from({ length: count }, (_, idx) => addDays(start, idx));
}

export function formatDurationAgoOrLeft(dueAt: string, now: Date = new Date()): string {
  const diffMin = Math.round((parseLocalDateTime(dueAt).getTime() - now.getTime()) / 60_000);
  const abs = Math.abs(diffMin);
  if (abs < 1) return 'Now';
  if (abs < 60) return diffMin > 0 ? `in ${abs}m` : `${abs}m ago`;
  const hours = Math.round(abs / 60);
  if (hours < 24) return diffMin > 0 ? `in ${hours}h` : `${hours}h ago`;
  const days = Math.round(hours / 24);
  return diffMin > 0 ? `in ${days}d` : `${days}d ago`;
}
