import { useMemo, useState } from 'react';
import { Bell, CalendarCheck2, Check, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import type { Activity, ActivityCategory } from '../types/activity';
import { CATEGORIES } from '../types/activity';
import {
  formatDurationAgoOrLeft,
  formatHeaderDate,
  getDateKey,
  getGreeting,
  parseLocalDateTime,
  toLocalDateKey,
} from '../utils/dates';
import { ActivityCard } from '../components/ActivityCard';

interface TodayViewProps {
  activities: Activity[];
  isDark: boolean;
  dueReminders: Activity[];
  onDismissReminder: (id: string) => void;
  onToggleComplete: (activity: Activity) => void;
  onSnooze: (activity: Activity, minutes: number | 'tomorrow') => void;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onAddToCalendar: (activity: Activity) => void;
  onOpenNew: () => void;
}

export function TodayView({
  activities,
  isDark,
  dueReminders,
  onDismissReminder,
  onToggleComplete,
  onSnooze,
  onEdit,
  onDelete,
  onAddToCalendar,
  onOpenNew,
}: TodayViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | 'all'>('all');
  const [showCompleted, setShowCompleted] = useState(true);

  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const { weekday, dateLabel } = formatHeaderDate(now);

  const { overdue, upNext, completedToday, progressTotal, progressDone, progressPct } =
    useMemo(() => {
      const sortByDue = (a: Activity, b: Activity) =>
        parseLocalDateTime(a.dueAt).getTime() - parseLocalDateTime(b.dueAt).getTime();

      const filtered =
        selectedCategory === 'all'
          ? activities
          : activities.filter((item) => item.category === selectedCategory);

      const overdueItems: Activity[] = [];
      const upNextItems: Activity[] = [];
      const completedItems: Activity[] = [];

      let allTodayTotal = 0;
      let allTodayDone = 0;

      for (const item of activities) {
        const key = getDateKey(item.dueAt);
        const isTodayOrPastPending = item.status === 'pending' && key <= todayKey;
        const isCompletedToday =
          item.status === 'completed' &&
          (key === todayKey ||
            (item.completedAt ? toLocalDateKey(new Date(item.completedAt)) === todayKey : false));
        if (isTodayOrPastPending || isCompletedToday) {
          allTodayTotal += 1;
          if (item.status === 'completed') allTodayDone += 1;
        }
      }

      for (const item of filtered) {
        const dueDate = parseLocalDateTime(item.dueAt);
        const key = getDateKey(item.dueAt);

        if (item.status === 'completed') {
          const completedOnToday = item.completedAt
            ? toLocalDateKey(new Date(item.completedAt)) === todayKey
            : false;
          if (key === todayKey || completedOnToday) {
            completedItems.push(item);
          }
          continue;
        }

        if (dueDate.getTime() < now.getTime()) {
          overdueItems.push(item);
        } else if (key === todayKey) {
          upNextItems.push(item);
        }
      }

      overdueItems.sort(sortByDue);
      upNextItems.sort(sortByDue);
      completedItems.sort(sortByDue);

      const pct = allTodayTotal === 0 ? 0 : Math.round((allTodayDone / allTodayTotal) * 100);
      return {
        overdue: overdueItems,
        upNext: upNextItems,
        completedToday: completedItems,
        progressTotal: allTodayTotal,
        progressDone: allTodayDone,
        progressPct: pct,
      };
    }, [activities, selectedCategory, todayKey, now.getMinutes()]);

  const hasVisibleItems =
    overdue.length > 0 || upNext.length > 0 || completedToday.length > 0;

  return (
    <section className="app-content" aria-label="Today's activities">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">{getGreeting(now)} · {weekday}</p>
          <h1 className="page-title">{dateLabel}</h1>
        </div>
        <span className="header-badge tabular">
          <CalendarCheck2 size={14} />
          {progressDone}/{progressTotal}
        </span>
      </header>

      <div className="progress-card" aria-label="Daily progress">
        <div className="progress-top">
          <div>
            <p className="progress-label">
              {progressTotal === 0
                ? 'Nothing scheduled yet'
                : progressDone === progressTotal
                ? 'All caught up for today'
                : `${progressTotal - progressDone} left to finish`}
            </p>
            <p className="progress-sub tabular">
              {progressTotal === 0
                ? 'Tap + to add your first activity'
                : `${progressDone} of ${progressTotal} completed`}
            </p>
          </div>
          <span className="progress-pct tabular">{progressPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {dueReminders.length > 0 && (
        <div className="reminder-banner" role="alert">
          <div className="reminder-banner-icon" aria-hidden="true">
            <Bell size={16} />
          </div>
          <div className="reminder-banner-body">
            <p className="reminder-banner-title">{dueReminders[0].title}</p>
            <p className="reminder-banner-sub">
              Due {formatDurationAgoOrLeft(dueReminders[0].dueAt, now)}
            </p>
          </div>
          <div className="reminder-banner-actions">
            <button
              type="button"
              className="banner-btn primary"
              onClick={() => {
                onToggleComplete(dueReminders[0]);
                onDismissReminder(dueReminders[0].id);
              }}
            >
              <Check size={13} /> Done
            </button>
            <button
              type="button"
              className="banner-btn"
              onClick={() => onDismissReminder(dueReminders[0].id)}
            >
              Later
            </button>
          </div>
        </div>
      )}

      <div className="chip-row" role="tablist" aria-label="Filter by category">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          className={`filter-chip ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat.id}
            className={`filter-chip ${selectedCategory === cat.id ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat.id)}
          >
            <span className="chip-dot" style={{ background: cat.color }} />
            {cat.label}
          </button>
        ))}
      </div>

      {!hasVisibleItems ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Sparkles size={22} />
          </div>
          <h2 className="empty-title">
            {selectedCategory === 'all' ? 'Your day is clear' : 'No matches in this category'}
          </h2>
          <p className="empty-text">
            {selectedCategory === 'all'
              ? 'Add tasks, errands, or recurring habits so you never miss them.'
              : 'Try switching back to All or add a new activity for today.'}
          </p>
          <button type="button" className="btn-primary" onClick={onOpenNew}>
            Add an activity
          </button>
        </div>
      ) : (
        <>
          {overdue.length > 0 && (
            <div className="section-group">
              <div className="section-header">
                <h2 className="section-title overdue">
                  Overdue
                  <span className="section-count overdue tabular">{overdue.length}</span>
                </h2>
              </div>
              <div className="activity-list">
                {overdue.map((item) => (
                  <ActivityCard
                    key={item.id}
                    activity={item}
                    isDark={isDark}
                    isOverdue
                    onToggleComplete={onToggleComplete}
                    onSnooze={onSnooze}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onAddToCalendar={onAddToCalendar}
                  />
                ))}
              </div>
            </div>
          )}

          {upNext.length > 0 && (
            <div className="section-group">
              <div className="section-header">
                <h2 className="section-title">
                  Up next
                  <span className="section-count tabular">{upNext.length}</span>
                </h2>
              </div>
              <div className="activity-list">
                {upNext.map((item) => (
                  <ActivityCard
                    key={item.id}
                    activity={item}
                    isDark={isDark}
                    isOverdue={false}
                    onToggleComplete={onToggleComplete}
                    onSnooze={onSnooze}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onAddToCalendar={onAddToCalendar}
                  />
                ))}
              </div>
            </div>
          )}

          {completedToday.length > 0 && (
            <div className="section-group">
              <div className="section-header">
                <h2 className="section-title">
                  Completed
                  <span className="section-count tabular">{completedToday.length}</span>
                </h2>
                <button
                  type="button"
                  className="section-toggle-btn"
                  onClick={() => setShowCompleted((prev) => !prev)}
                >
                  {showCompleted ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      Hide <ChevronUp size={14} />
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      Show <ChevronDown size={14} />
                    </span>
                  )}
                </button>
              </div>
              {showCompleted && (
                <div className="activity-list">
                  {completedToday.map((item) => (
                    <ActivityCard
                      key={item.id}
                      activity={item}
                      isDark={isDark}
                      isOverdue={false}
                      onToggleComplete={onToggleComplete}
                      onSnooze={onSnooze}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onAddToCalendar={onAddToCalendar}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
