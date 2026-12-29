import type { Activity, ActivityInput, ThemePreference } from '../types/activity';
import { addDays, addMinutes, startOfDay, toLocalDateTimeString } from '../utils/dates';

const STORAGE_KEY = 'activity-tracker:activities:v1';
const THEME_KEY = 'activity-tracker:theme:v1';
const INITIALIZED_KEY = 'activity-tracker:initialized:v1';

/**
 * Storage contract designed so we can swap LocalStorageActivityStore
 * for an ApiActivityStore (calling NestJS + Firestore on Google Cloud) later
 * without changing any UI component.
 */
export interface ActivityStore {
  getAll(): Promise<Activity[]>;
  saveAll(activities: Activity[]): Promise<void>;
  create(input: ActivityInput): Promise<Activity>;
  update(id: string, patch: Partial<Activity>): Promise<Activity | null>;
  remove(id: string): Promise<void>;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `act-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function buildAt(dayOffset: number, hour: number, minute: number): string {
  const base = addDays(startOfDay(new Date()), dayOffset);
  base.setHours(hour, minute, 0, 0);
  return toLocalDateTimeString(base);
}

/** Helpful starter activities shown only on a brand-new device so the UI isn't empty. */
export function createSampleActivities(): Activity[] {
  const nowIso = new Date().toISOString();
  const soon = toLocalDateTimeString(addMinutes(new Date(), 45));

  return [
    {
      id: generateId(),
      title: 'Drink water & morning stretch',
      notes: '10 minutes mobility before checking messages',
      dueAt: buildAt(0, 8, 0),
      reminderMinutesBefore: 10,
      repeat: 'daily',
      category: 'health',
      priority: 'medium',
      status: 'completed',
      completedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      title: 'Review today’s top priorities',
      notes: 'Pick 2 must-finish tasks so nothing gets forgotten',
      dueAt: soon,
      reminderMinutesBefore: 10,
      repeat: 'weekdays',
      category: 'work',
      priority: 'high',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      title: 'Pick up groceries for dinner',
      notes: 'Milk, vegetables, fruit, oats',
      dueAt: buildAt(0, 18, 30),
      reminderMinutesBefore: 30,
      repeat: 'none',
      category: 'errands',
      priority: 'medium',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      title: 'Call parents to catch up',
      dueAt: buildAt(0, 20, 0),
      reminderMinutesBefore: 10,
      repeat: 'weekly',
      category: 'personal',
      priority: 'medium',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      title: 'Pay electricity bill',
      notes: 'Check autopay status before the due date',
      dueAt: buildAt(1, 10, 0),
      reminderMinutesBefore: 60,
      repeat: 'monthly',
      category: 'errands',
      priority: 'high',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: generateId(),
      title: 'Evening walk — 30 minutes',
      dueAt: buildAt(2, 17, 45),
      reminderMinutesBefore: 10,
      repeat: 'daily',
      category: 'health',
      priority: 'low',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

function readRaw(): Activity[] {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!initialized && !raw) {
      const seeded = createSampleActivities();
      localStorage.setItem(INITIALIZED_KEY, '1');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Activity[]) : [];
  } catch {
    return [];
  }
}

function writeRaw(activities: Activity[]): void {
  localStorage.setItem(INITIALIZED_KEY, '1');
  localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
}

export class LocalStorageActivityStore implements ActivityStore {
  async getAll(): Promise<Activity[]> {
    return readRaw();
  }

  async saveAll(activities: Activity[]): Promise<void> {
    writeRaw(activities);
  }

  async create(input: ActivityInput): Promise<Activity> {
    const now = new Date().toISOString();
    const activity: Activity = {
      id: generateId(),
      title: input.title.trim(),
      notes: input.notes?.trim() || undefined,
      dueAt: input.dueAt,
      reminderMinutesBefore: input.reminderMinutesBefore,
      repeat: input.repeat,
      category: input.category,
      priority: input.priority,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    const next = [activity, ...readRaw()];
    writeRaw(next);
    return activity;
  }

  async update(id: string, patch: Partial<Activity>): Promise<Activity | null> {
    const current = readRaw();
    let updatedItem: Activity | null = null;
    const next = current.map((item) => {
      if (item.id !== id) return item;
      updatedItem = {
        ...item,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return updatedItem;
    });
    writeRaw(next);
    return updatedItem;
  }

  async remove(id: string): Promise<void> {
    const next = readRaw().filter((item) => item.id !== id);
    writeRaw(next);
  }
}

/** Single exported store instance — swap here when migrating to NestJS API. */
export const activityStore: ActivityStore = new LocalStorageActivityStore();

export function loadThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return 'system';
}

export function saveThemePreference(theme: ThemePreference): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

export function exportActivitiesJson(activities: Activity[]): void {
  const payload = {
    app: 'activity-tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    activities,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `activity-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedActivities(jsonText: string): Activity[] {
  const parsed = JSON.parse(jsonText);
  const list = Array.isArray(parsed) ? parsed : parsed?.activities;
  if (!Array.isArray(list)) {
    throw new Error('Invalid backup format. Expected a list of activities.');
  }
  return list
    .filter(
      (item): item is Activity =>
        Boolean(item) &&
        typeof item.title === 'string' &&
        typeof item.dueAt === 'string'
    )
    .map((item) => ({
      ...item,
      id: typeof item.id === 'string' ? item.id : generateId(),
      notes: typeof item.notes === 'string' ? item.notes : undefined,
      reminderMinutesBefore:
        typeof item.reminderMinutesBefore === 'number' ? item.reminderMinutesBefore : null,
      repeat: item.repeat || 'none',
      category: item.category || 'personal',
      priority: item.priority || 'medium',
      status: item.status === 'completed' ? 'completed' : 'pending',
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
}
