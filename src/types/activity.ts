export type ActivityCategory = 'work' | 'personal' | 'health' | 'errands';

export type ActivityPriority = 'low' | 'medium' | 'high';

export type RepeatRule = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export type ActivityStatus = 'pending' | 'completed';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Activity {
  id: string;
  title: string;
  notes?: string;
  /** Local ISO-like timestamp string: "YYYY-MM-DDTHH:mm" */
  dueAt: string;
  /** Minutes before dueAt to trigger reminder (null = no reminder) */
  reminderMinutesBefore: number | null;
  repeat: RepeatRule;
  category: ActivityCategory;
  priority: ActivityPriority;
  status: ActivityStatus;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityInput {
  title: string;
  notes?: string;
  dueAt: string;
  reminderMinutesBefore: number | null;
  repeat: RepeatRule;
  category: ActivityCategory;
  priority: ActivityPriority;
}

export interface CategoryMeta {
  id: ActivityCategory;
  label: string;
  color: string;
  softBg: string;
  softBgDark: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'work',
    label: 'Work',
    color: '#2563EB',
    softBg: '#EFF6FF',
    softBgDark: 'rgba(37, 99, 235, 0.18)',
  },
  {
    id: 'personal',
    label: 'Personal',
    color: '#0F766E',
    softBg: '#E6F4F1',
    softBgDark: 'rgba(45, 212, 191, 0.16)',
  },
  {
    id: 'health',
    label: 'Health',
    color: '#16A34A',
    softBg: '#ECFDF3',
    softBgDark: 'rgba(34, 197, 94, 0.16)',
  },
  {
    id: 'errands',
    label: 'Errands',
    color: '#D97706',
    softBg: '#FFF7ED',
    softBgDark: 'rgba(245, 158, 11, 0.16)',
  },
];

export const CATEGORY_MAP: Record<ActivityCategory, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ActivityCategory, CategoryMeta>
);

export const REPEAT_OPTIONS: { value: RepeatRule; label: string; shortLabel: string }[] = [
  { value: 'none', label: 'Once', shortLabel: '' },
  { value: 'daily', label: 'Daily', shortLabel: 'Daily' },
  { value: 'weekdays', label: 'Weekdays', shortLabel: 'Weekdays' },
  { value: 'weekly', label: 'Weekly', shortLabel: 'Weekly' },
  { value: 'monthly', label: 'Monthly', shortLabel: 'Monthly' },
];

export const REMINDER_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'None' },
  { value: 0, label: 'At time' },
  { value: 10, label: '10 min before' },
  { value: 30, label: '30 min before' },
  { value: 60, label: '1 hr before' },
];

export const PRIORITY_OPTIONS: { value: ActivityPriority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: '#64748B' },
  { value: 'medium', label: 'Medium', color: '#D97706' },
  { value: 'high', label: 'High', color: '#DC2626' },
];
