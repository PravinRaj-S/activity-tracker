import { useEffect, useState } from 'react';
import { CalendarPlus, Trash2, X } from 'lucide-react';
import type {
  Activity,
  ActivityCategory,
  ActivityInput,
  ActivityPriority,
  RepeatRule,
} from '../types/activity';
import {
  CATEGORIES,
  PRIORITY_OPTIONS,
  REMINDER_OPTIONS,
  REPEAT_OPTIONS,
} from '../types/activity';
import {
  addDays,
  addMinutes,
  getDefaultDueAt,
  startOfDay,
  toLocalDateTimeString,
} from '../utils/dates';

interface QuickAddSheetProps {
  open: boolean;
  editingActivity: Activity | null;
  onClose: () => void;
  onSave: (input: ActivityInput, editingId?: string) => void;
  onDelete?: (activity: Activity) => void;
  onAddToCalendar?: (activity: Activity) => void;
}

export function QuickAddSheet({
  open,
  editingActivity,
  onClose,
  onSave,
  onDelete,
  onAddToCalendar,
}: QuickAddSheetProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueAt, setDueAt] = useState(getDefaultDueAt());
  const [repeat, setRepeat] = useState<RepeatRule>('none');
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState<number | null>(10);
  const [category, setCategory] = useState<ActivityCategory>('personal');
  const [priority, setPriority] = useState<ActivityPriority>('medium');

  useEffect(() => {
    if (!open) return;
    if (editingActivity) {
      setTitle(editingActivity.title);
      setNotes(editingActivity.notes || '');
      setDueAt(editingActivity.dueAt);
      setRepeat(editingActivity.repeat);
      setReminderMinutesBefore(editingActivity.reminderMinutesBefore);
      setCategory(editingActivity.category);
      setPriority(editingActivity.priority);
    } else {
      setTitle('');
      setNotes('');
      setDueAt(getDefaultDueAt());
      setRepeat('none');
      setReminderMinutesBefore(10);
      setCategory('personal');
      setPriority('medium');
    }
  }, [open, editingActivity]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const applyPreset = (preset: '30m' | '1h' | 'tonight' | 'tomorrow') => {
    const now = new Date();
    let target: Date;
    if (preset === '30m') {
      target = addMinutes(now, 30);
    } else if (preset === '1h') {
      target = addMinutes(now, 60);
    } else if (preset === 'tonight') {
      target = startOfDay(now);
      target.setHours(20, 0, 0, 0);
      if (target.getTime() <= now.getTime()) {
        target = addDays(target, 1);
      }
    } else {
      target = addDays(startOfDay(now), 1);
      target.setHours(9, 0, 0, 0);
    }
    setDueAt(toLocalDateTimeString(target));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSave(
      {
        title: trimmed,
        notes: notes.trim() || undefined,
        dueAt: dueAt || getDefaultDueAt(),
        repeat,
        reminderMinutesBefore,
        category,
        priority,
      },
      editingActivity?.id
    );
    onClose();
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-heading"
      onClick={onClose}
    >
      <form
        className="sheet-panel"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 id="sheet-heading" className="sheet-title">
            {editingActivity ? 'Edit activity' : 'New activity'}
          </h2>
          <button
            type="button"
            className="icon-close-btn"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          <div className="field-group">
            <label htmlFor="activity-title-input" className="field-label">
              What do you need to remember?
            </label>
            <input
              id="activity-title-input"
              type="text"
              className="text-input"
              placeholder="e.g., Pay electricity bill, Take vitamins..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="activity-due-input" className="field-label">
              Date & time
            </label>
            <input
              id="activity-due-input"
              type="datetime-local"
              className="text-input tabular"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              required
            />
            <div className="preset-row">
              <button type="button" className="option-pill" onClick={() => applyPreset('30m')}>
                In 30m
              </button>
              <button type="button" className="option-pill" onClick={() => applyPreset('1h')}>
                In 1h
              </button>
              <button type="button" className="option-pill" onClick={() => applyPreset('tonight')}>
                Tonight 8 PM
              </button>
              <button type="button" className="option-pill" onClick={() => applyPreset('tomorrow')}>
                Tomorrow 9 AM
              </button>
            </div>
          </div>

          <div className="two-col">
            <div className="field-group">
              <label htmlFor="activity-repeat-select" className="field-label">
                Repeat
              </label>
              <select
                id="activity-repeat-select"
                className="select-input"
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as RepeatRule)}
              >
                {REPEAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="activity-reminder-select" className="field-label">
                Reminder
              </label>
              <select
                id="activity-reminder-select"
                className="select-input"
                value={reminderMinutesBefore === null ? 'none' : String(reminderMinutesBefore)}
                onChange={(e) =>
                  setReminderMinutesBefore(
                    e.target.value === 'none' ? null : Number(e.target.value)
                  )
                }
              >
                {REMINDER_OPTIONS.map((opt) => (
                  <option
                    key={opt.value === null ? 'none' : opt.value}
                    value={opt.value === null ? 'none' : String(opt.value)}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Category</span>
            <div className="preset-row">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`option-pill ${category === item.id ? 'selected' : ''}`}
                  onClick={() => setCategory(item.id)}
                >
                  <span className="chip-dot" style={{ background: item.color }} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Priority</span>
            <div className="preset-row">
              {PRIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`option-pill ${priority === opt.value ? 'selected' : ''}`}
                  onClick={() => setPriority(opt.value)}
                >
                  <span className="chip-dot" style={{ background: opt.color }} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="activity-notes-input" className="field-label">
              Notes (optional)
            </label>
            <textarea
              id="activity-notes-input"
              className="textarea-input"
              placeholder="Any extra details or links..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {editingActivity && (onAddToCalendar || onDelete) && (
            <div className="preset-row" style={{ paddingTop: 4 }}>
              {onAddToCalendar && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onAddToCalendar(editingActivity)}
                >
                  <CalendarPlus size={14} />
                  Add to Calendar (.ics)
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="btn-danger-outline"
                  onClick={() => {
                    onDelete(editingActivity);
                    onClose();
                  }}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              )}
            </div>
          )}
        </div>

        <div className="sheet-footer">
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '11px 16px', borderRadius: '14px' }}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            id="save-activity-btn"
            className="btn-primary"
            style={{ flex: 1 }}
            disabled={!title.trim()}
          >
            {editingActivity ? 'Save changes' : 'Add activity'}
          </button>
        </div>
      </form>
    </div>
  );
}
