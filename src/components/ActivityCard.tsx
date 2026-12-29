import { useState } from 'react';
import {
  Bell,
  CalendarPlus,
  Check,
  Clock,
  Flag,
  MoreHorizontal,
  Pencil,
  Repeat,
  Sun,
  Trash2,
} from 'lucide-react';
import type { Activity } from '../types/activity';
import { CATEGORY_MAP, REPEAT_OPTIONS } from '../types/activity';
import { formatDueShort, getReminderLabel } from '../utils/dates';

interface ActivityCardProps {
  activity: Activity;
  isDark: boolean;
  isOverdue: boolean;
  onToggleComplete: (activity: Activity) => void;
  onSnooze: (activity: Activity, minutes: number | 'tomorrow') => void;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onAddToCalendar: (activity: Activity) => void;
}

export function ActivityCard({
  activity,
  isDark,
  isOverdue,
  onToggleComplete,
  onSnooze,
  onEdit,
  onDelete,
  onAddToCalendar,
}: ActivityCardProps) {
  const [expanded, setExpanded] = useState(false);
  const category = CATEGORY_MAP[activity.category];
  const isCompleted = activity.status === 'completed';
  const repeatLabel =
    REPEAT_OPTIONS.find((opt) => opt.value === activity.repeat)?.shortLabel || '';
  const reminderLabel = getReminderLabel(activity.reminderMinutesBefore);

  return (
    <article
      className={`activity-card ${isCompleted ? 'completed' : ''}`}
      data-activity-id={activity.id}
    >
      <div className="activity-main">
        <button
          type="button"
          id={`check-${activity.id}`}
          className={`check-btn ${isCompleted ? 'checked' : ''}`}
          aria-label={isCompleted ? `Mark "${activity.title}" incomplete` : `Complete "${activity.title}"`}
          onClick={() => onToggleComplete(activity)}
        >
          {isCompleted && <Check size={14} strokeWidth={3} />}
        </button>

        <button
          type="button"
          className="activity-body"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          <div className="activity-title-row">
            <h3 className="activity-title">{activity.title}</h3>
          </div>

          {activity.notes && <p className="activity-notes">{activity.notes}</p>}

          <div className="activity-meta">
            <span className={`meta-pill tabular ${isOverdue && !isCompleted ? 'overdue' : ''}`}>
              <Clock size={11} strokeWidth={2.4} />
              {formatDueShort(activity.dueAt)}
            </span>

            <span
              className="meta-pill"
              style={{
                background: isDark ? category.softBgDark : category.softBg,
                color: isDark ? '#e5eef2' : category.color,
              }}
            >
              <span className="chip-dot" style={{ background: category.color }} />
              {category.label}
            </span>

            {repeatLabel && (
              <span className="meta-pill">
                <Repeat size={11} strokeWidth={2.3} />
                {repeatLabel}
              </span>
            )}

            {reminderLabel && !isCompleted && (
              <span className="meta-pill">
                <Bell size={11} strokeWidth={2.3} />
                {reminderLabel}
              </span>
            )}

            {activity.priority === 'high' && !isCompleted && (
              <span className="meta-pill high">
                <Flag size={10} strokeWidth={2.5} />
                High
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          className="more-btn"
          aria-label={`Actions for "${activity.title}"`}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <MoreHorizontal size={18} />
        </button>
      </div>

      {expanded && (
        <div className="card-actions">
          {!isCompleted && (
            <>
              <button
                type="button"
                className="action-btn"
                onClick={() => {
                  onSnooze(activity, 30);
                  setExpanded(false);
                }}
              >
                <Clock size={13} />
                +30m
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() => {
                  onSnooze(activity, 'tomorrow');
                  setExpanded(false);
                }}
              >
                <Sun size={13} />
                Tomorrow
              </button>
            </>
          )}

          <button
            type="button"
            className="action-btn"
            onClick={() => onAddToCalendar(activity)}
          >
            <CalendarPlus size={13} />
            Calendar
          </button>

          <button
            type="button"
            className="action-btn"
            onClick={() => {
              setExpanded(false);
              onEdit(activity);
            }}
          >
            <Pencil size={13} />
            Edit
          </button>

          <button
            type="button"
            className="action-btn danger"
            onClick={() => onDelete(activity)}
          >
            <Trash2 size={13} />
            Delete
          </button>
        </div>
      )}
    </article>
  );
}
