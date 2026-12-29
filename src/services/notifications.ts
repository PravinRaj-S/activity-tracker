import type { Activity } from '../types/activity';
import { addMinutes, parseLocalDateTime } from '../utils/dates';

const NOTIFIED_KEY = 'activity-tracker:notified:v1';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showBrowserNotification(title: string, body: string): void {
  if (getNotificationPermission() !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: `${import.meta.env.BASE_URL}icon.svg`,
      badge: `${import.meta.env.BASE_URL}icon.svg`,
      tag: title,
    });
  } catch {
    // Some mobile browsers require a Service Worker for Notification constructor.
  }
}

function getNotifiedSet(): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function saveNotifiedSet(set: Set<string>): void {
  try {
    const arr = Array.from(set).slice(-200);
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(arr));
  } catch {
    // ignore
  }
}

export function getDueReminders(activities: Activity[], now: Date = new Date()): Activity[] {
  const notified = getNotifiedSet();
  const dueNow: Activity[] = [];

  for (const act of activities) {
    if (act.status !== 'pending' || act.reminderMinutesBefore === null) continue;
    const dueTime = parseLocalDateTime(act.dueAt).getTime();
    const remindTime = dueTime - act.reminderMinutesBefore * 60_000;
    const key = `${act.id}@${act.dueAt}@${act.reminderMinutesBefore}`;

    // Trigger if we're past the reminder time and within 12 hours of due time
    if (
      now.getTime() >= remindTime &&
      now.getTime() <= dueTime + 12 * 3_600_000 &&
      !notified.has(key)
    ) {
      notified.add(key);
      dueNow.push(act);
    }
  }

  if (dueNow.length > 0) {
    saveNotifiedSet(notified);
  }

  return dueNow;
}

function toIcsTimestamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function getRrule(repeat: Activity['repeat']): string | null {
  switch (repeat) {
    case 'daily':
      return 'FREQ=DAILY';
    case 'weekdays':
      return 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
    case 'weekly':
      return 'FREQ=WEEKLY';
    case 'monthly':
      return 'FREQ=MONTHLY';
    default:
      return null;
  }
}

/**
 * Download an .ics calendar event so the user's native mobile Calendar app
 * rings reliably even when the browser tab is closed.
 */
export function downloadActivityIcs(activity: Activity): void {
  const start = parseLocalDateTime(activity.dueAt);
  const end = addMinutes(start, 30);
  const now = new Date();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Activity Tracker//Day-to-Day Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${activity.id}@activity-tracker`,
    `DTSTAMP:${toIcsTimestamp(now)}`,
    `DTSTART:${toIcsTimestamp(start)}`,
    `DTEND:${toIcsTimestamp(end)}`,
    `SUMMARY:${escapeIcsText(activity.title)}`,
  ];

  if (activity.notes) {
    lines.push(`DESCRIPTION:${escapeIcsText(activity.notes)}`);
  }

  const rrule = getRrule(activity.repeat);
  if (rrule) {
    lines.push(`RRULE:${rrule}`);
  }

  if (activity.reminderMinutesBefore !== null) {
    lines.push('BEGIN:VALARM');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcsText(activity.title)}`);
    lines.push(`TRIGGER:-PT${activity.reminderMinutesBefore}M`);
    lines.push('END:VALARM');
  }

  lines.push('END:VEVENT');
  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = activity.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  link.href = url;
  link.download = `${safeName || 'activity'}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
