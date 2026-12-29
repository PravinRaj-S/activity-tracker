import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import type { Activity } from '../types/activity';
import {
  formatRelativeDay,
  getDateKey,
  getUpcomingDays,
  parseLocalDateTime,
  toLocalDateKey,
} from '../utils/dates';
import { ActivityCard } from '../components/ActivityCard';

interface UpcomingViewProps {
  activities: Activity[];
  isDark: boolean;
  onToggleComplete: (activity: Activity) => void;
  onSnooze: (activity: Activity, minutes: number | 'tomorrow') => void;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onAddToCalendar: (activity: Activity) => void;
  onOpenNew: () => void;
}

export function UpcomingView({
  activities,
  isDark,
  onToggleComplete,
  onSnooze,
  onEdit,
  onDelete,
  onAddToCalendar,
  onOpenNew,
}: UpcomingViewProps) {
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const now = new Date();
  const days = useMemo(() => getUpcomingDays(7, now), [toLocalDateKey(now)]);

  const pendingActivities = useMemo(
    () =>
      activities
        .filter((item) => item.status === 'pending')
        .sort(
          (a, b) =>
            parseLocalDateTime(a.dueAt).getTime() - parseLocalDateTime(b.dueAt).getTime()
        ),
    [activities]
  );

  const countByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of pendingActivities) {
      const key = getDateKey(item.dueAt);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [pendingActivities]);

  const grouped = useMemo(() => {
    const filtered = selectedDayKey
      ? pendingActivities.filter((item) => getDateKey(item.dueAt) === selectedDayKey)
      : pendingActivities;

    const groups = new Map<string, Activity[]>();
    for (const item of filtered) {
      const key = getDateKey(item.dueAt);
      const list = groups.get(key) || [];
      list.push(item);
      groups.set(key, list);
    }

    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [pendingActivities, selectedDayKey]);

  return (
    <section className="app-content" aria-label="Upcoming activities">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Next 7 days & beyond</p>
          <h1 className="page-title">Upcoming</h1>
        </div>
        {selectedDayKey && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setSelectedDayKey(null)}
          >
            Show all
          </button>
        )}
      </header>

      <div className="day-strip" role="tablist" aria-label="Select day">
        {days.map((date) => {
          const key = toLocalDateKey(date);
          const count = countByDay.get(key) || 0;
          const isSelected = selectedDayKey === key;
          const weekdayShort = date.toLocaleDateString([], { weekday: 'short' }).slice(0, 3);
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`day-pill ${isSelected ? 'active' : ''}`}
              onClick={() => setSelectedDayKey((prev) => (prev === key ? null : key))}
            >
              <span className="day-weekday">{weekdayShort}</span>
              <span className="day-num tabular">{date.getDate()}</span>
              <span className="day-dot-row" aria-hidden="true">
                {Array.from({ length: Math.min(count, 3) }).map((_, idx) => (
                  <span key={idx} className="day-dot" />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {grouped.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <CalendarDays size={22} />
          </div>
          <h2 className="empty-title">
            {selectedDayKey ? 'Nothing on this day' : 'No upcoming activities'}
          </h2>
          <p className="empty-text">
            {selectedDayKey
              ? 'Tap Show all to browse the rest of your schedule, or add a reminder here.'
              : 'Plan ahead by adding upcoming events or repeating habits.'}
          </p>
          <button type="button" className="btn-primary" onClick={onOpenNew}>
            Schedule an activity
          </button>
        </div>
      ) : (
        grouped.map(([dateKey, items]) => (
          <div key={dateKey} className="section-group">
            <div className="section-header">
              <h2 className="section-title">
                {formatRelativeDay(dateKey, now)}
                <span className="section-count tabular">{items.length}</span>
              </h2>
            </div>
            <div className="activity-list">
              {items.map((item) => (
                <ActivityCard
                  key={item.id}
                  activity={item}
                  isDark={isDark}
                  isOverdue={parseLocalDateTime(item.dueAt).getTime() < now.getTime()}
                  onToggleComplete={onToggleComplete}
                  onSnooze={onSnooze}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onAddToCalendar={onAddToCalendar}
                />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  );
}
