import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Activity, ActivityInput, ThemePreference } from './types/activity';
import {
  activityStore,
  createSampleActivities,
  exportActivitiesJson,
  loadThemePreference,
  parseImportedActivities,
  saveThemePreference,
} from './services/activityStore';
import {
  downloadActivityIcs,
  getDueReminders,
  getNotificationPermission,
  requestNotificationPermission,
  showBrowserNotification,
  type NotificationPermissionState,
} from './services/notifications';
import {
  addDays,
  addMinutes,
  getNextOccurrence,
  parseLocalDateTime,
  startOfDay,
  toLocalDateTimeString,
} from './utils/dates';
import { BottomNav, type AppTab } from './components/BottomNav';
import { QuickAddSheet } from './components/QuickAddSheet';
import { TodayView } from './pages/TodayView';
import { UpcomingView } from './pages/UpcomingView';
import { SettingsView } from './pages/SettingsView';

interface ToastState {
  message: string;
  undo?: () => void;
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function App() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [theme, setTheme] = useState<ThemePreference>(() => loadThemePreference());
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemDark());
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [dueReminders, setDueReminders] = useState<Activity[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const isDark = theme === 'dark' || (theme === 'system' && systemDark);

  const showToast = useCallback((message: string, undo?: () => void) => {
    setToast({ message, undo });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Load activities on mount
  useEffect(() => {
    activityStore.getAll().then((items) => {
      setActivities(items);
      setLoaded(true);
    });
  }, []);

  // Track system dark mode preference
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0f1316' : '#f3f5f2');
    }
  }, [isDark]);

  // Poll for due reminders while app is open
  useEffect(() => {
    if (!loaded) return;
    const checkReminders = () => {
      const due = getDueReminders(activities, new Date());
      if (due.length > 0) {
        setDueReminders((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          return [...due.filter((d) => !existingIds.has(d.id)), ...prev];
        });
        due.forEach((act) => {
          showBrowserNotification(
            act.title,
            act.notes || 'Reminder from Activity Tracker'
          );
        });
      }
    };
    checkReminders();
    const id = window.setInterval(checkReminders, 30_000);
    return () => window.clearInterval(id);
  }, [activities, loaded]);

  const persistList = async (next: Activity[]) => {
    setActivities(next);
    await activityStore.saveAll(next);
  };

  const handleThemeChange = (nextTheme: ThemePreference) => {
    setTheme(nextTheme);
    saveThemePreference(nextTheme);
  };

  const handleOpenNew = () => {
    setEditingActivity(null);
    setSheetOpen(true);
  };

  const handleEdit = (activity: Activity) => {
    setEditingActivity(activity);
    setSheetOpen(true);
  };

  const handleSaveActivity = async (input: ActivityInput, editingId?: string) => {
    if (editingId) {
      const updated = await activityStore.update(editingId, input);
      if (updated) {
        setActivities((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        showToast('Activity updated');
      }
    } else {
      const created = await activityStore.create(input);
      setActivities((prev) => [created, ...prev]);
      showToast('Activity added');
    }
  };

  const handleToggleComplete = async (activity: Activity) => {
    const previous = activities;
    const markingDone = activity.status !== 'completed';
    const nowIso = new Date().toISOString();

    if (markingDone) {
      const nextDue = getNextOccurrence(activity.dueAt, activity.repeat);
      const updatedCurrent: Activity = {
        ...activity,
        status: 'completed',
        completedAt: nowIso,
        updatedAt: nowIso,
      };
      let nextList = activities.map((item) =>
        item.id === activity.id ? updatedCurrent : item
      );

      if (nextDue) {
        const recurringCopy: Activity = {
          ...activity,
          id:
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          dueAt: nextDue,
          status: 'pending',
          completedAt: undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextList = [recurringCopy, ...nextList];
        await persistList(nextList);
        showToast(`Done! Next scheduled`, () => {
          void persistList(previous);
        });
      } else {
        await persistList(nextList);
        showToast('Activity completed', () => {
          void persistList(previous);
        });
      }
      setDueReminders((prev) => prev.filter((item) => item.id !== activity.id));
    } else {
      const reopened: Activity = {
        ...activity,
        status: 'pending',
        completedAt: undefined,
        updatedAt: nowIso,
      };
      const nextList = activities.map((item) =>
        item.id === activity.id ? reopened : item
      );
      await persistList(nextList);
      showToast('Moved back to pending');
    }
  };

  const handleSnooze = async (activity: Activity, snoozeBy: number | 'tomorrow') => {
    const previous = activities;
    let nextDate: Date;
    if (snoozeBy === 'tomorrow') {
      const original = parseLocalDateTime(activity.dueAt);
      nextDate = addDays(startOfDay(new Date()), 1);
      nextDate.setHours(original.getHours(), original.getMinutes(), 0, 0);
    } else {
      const now = new Date();
      const base = parseLocalDateTime(activity.dueAt);
      const anchor = base.getTime() > now.getTime() ? base : now;
      nextDate = addMinutes(anchor, snoozeBy);
    }

    const updated = await activityStore.update(activity.id, {
      dueAt: toLocalDateTimeString(nextDate),
      status: 'pending',
    });
    if (updated) {
      setActivities((prev) => prev.map((item) => (item.id === activity.id ? updated : item)));
      setDueReminders((prev) => prev.filter((item) => item.id !== activity.id));
      showToast(
        snoozeBy === 'tomorrow' ? 'Moved to tomorrow' : `Snoozed +${snoozeBy}m`,
        () => {
          void persistList(previous);
        }
      );
    }
  };

  const handleDelete = async (activity: Activity) => {
    const previous = activities;
    await activityStore.remove(activity.id);
    setActivities((prev) => prev.filter((item) => item.id !== activity.id));
    setDueReminders((prev) => prev.filter((item) => item.id !== activity.id));
    showToast('Activity deleted', () => {
      void persistList(previous);
    });
  };

  const handleAddToCalendar = (activity: Activity) => {
    downloadActivityIcs(activity);
    showToast('Calendar file (.ics) downloaded');
  };

  const handleRequestNotifications = async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
    if (next === 'granted') {
      showBrowserNotification(
        'Reminders enabled',
        'You will see browser alerts when activities are due.'
      );
    }
  };

  const handleTestNotification = () => {
    showBrowserNotification(
      'Activity Tracker test',
      'Browser reminders are working on this device.'
    );
    showToast('Test notification sent');
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedActivities(text);
      if (imported.length === 0) {
        showToast('No activities found in backup');
        return;
      }
      await persistList(imported);
      showToast(`Imported ${imported.length} activities`);
    } catch {
      showToast('Could not read backup file');
    }
  };

  const handleClearCompleted = async () => {
    const previous = activities;
    const remaining = activities.filter((item) => item.status !== 'completed');
    await persistList(remaining);
    showToast('Completed items cleared', () => {
      void persistList(previous);
    });
  };

  const handleLoadSamples = async () => {
    const samples = createSampleActivities();
    await persistList(samples);
    showToast('Sample activities loaded');
  };

  const handleResetAll = async () => {
    const previous = activities;
    await persistList([]);
    showToast('All data cleared', () => {
      void persistList(previous);
    });
  };

  return (
    <div className="app-shell">
      <main>
        {activeTab === 'today' && (
          <TodayView
            activities={activities}
            isDark={isDark}
            dueReminders={dueReminders}
            onDismissReminder={(id) =>
              setDueReminders((prev) => prev.filter((item) => item.id !== id))
            }
            onToggleComplete={handleToggleComplete}
            onSnooze={handleSnooze}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onAddToCalendar={handleAddToCalendar}
            onOpenNew={handleOpenNew}
          />
        )}

        {activeTab === 'upcoming' && (
          <UpcomingView
            activities={activities}
            isDark={isDark}
            onToggleComplete={handleToggleComplete}
            onSnooze={handleSnooze}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onAddToCalendar={handleAddToCalendar}
            onOpenNew={handleOpenNew}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            activities={activities}
            theme={theme}
            notificationPermission={permission}
            onThemeChange={handleThemeChange}
            onRequestNotifications={handleRequestNotifications}
            onTestNotification={handleTestNotification}
            onExport={() => exportActivitiesJson(activities)}
            onImport={handleImport}
            onClearCompleted={handleClearCompleted}
            onLoadSamples={handleLoadSamples}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      {toast && (
        <div className="toast-wrap" role="status" aria-live="polite">
          <div className="toast">
            <span>{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                className="toast-undo"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
              >
                Undo
              </button>
            )}
          </div>
        </div>
      )}

      {activeTab !== 'settings' && (
        <div className="fab-anchor">
          <div className="fab-inner">
            <button
              type="button"
              id="fab-add-activity"
              className="fab-btn"
              aria-label="Add new activity"
              onClick={handleOpenNew}
            >
              <Plus size={26} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <QuickAddSheet
        open={sheetOpen}
        editingActivity={editingActivity}
        onClose={() => setSheetOpen(false)}
        onSave={handleSaveActivity}
        onDelete={handleDelete}
        onAddToCalendar={handleAddToCalendar}
      />
    </div>
  );
}

export default App;
