import { useRef } from 'react';
import {
  Bell,
  Cloud,
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Activity, ThemePreference } from '../types/activity';
import type { NotificationPermissionState } from '../services/notifications';

interface SettingsViewProps {
  activities: Activity[];
  theme: ThemePreference;
  notificationPermission: NotificationPermissionState;
  onThemeChange: (theme: ThemePreference) => void;
  onRequestNotifications: () => void;
  onTestNotification: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onClearCompleted: () => void;
  onLoadSamples: () => void;
  onResetAll: () => void;
}

export function SettingsView({
  activities,
  theme,
  notificationPermission,
  onThemeChange,
  onRequestNotifications,
  onTestNotification,
  onExport,
  onImport,
  onClearCompleted,
  onLoadSamples,
  onResetAll,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const completedCount = activities.filter((item) => item.status === 'completed').length;

  const permissionLabel =
    notificationPermission === 'granted'
      ? 'Enabled on this browser'
      : notificationPermission === 'denied'
      ? 'Blocked in browser settings'
      : notificationPermission === 'unsupported'
      ? 'Not supported — use Add to Calendar (.ics)'
      : 'Not enabled yet';

  return (
    <section className="app-content" aria-label="Settings">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Preferences & backup</p>
          <h1 className="page-title">Settings</h1>
        </div>
      </header>

      <div className="section-group">
        <div className="section-header">
          <h2 className="section-title">Appearance</h2>
        </div>
        <div className="settings-card">
          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div className="settings-row-text">
              <p className="settings-label">Theme</p>
              <p className="settings-desc">Choose light, dark, or match your phone automatically.</p>
            </div>
            <div className="segmented" style={{ width: '100%', justifyContent: 'space-between' }}>
              <button
                type="button"
                className={`seg-btn ${theme === 'system' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onThemeChange('system')}
              >
                <Monitor size={14} /> Auto
              </button>
              <button
                type="button"
                className={`seg-btn ${theme === 'light' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onThemeChange('light')}
              >
                <Sun size={14} /> Light
              </button>
              <button
                type="button"
                className={`seg-btn ${theme === 'dark' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => onThemeChange('dark')}
              >
                <Moon size={14} /> Dark
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="section-group">
        <div className="section-header">
          <h2 className="section-title">Reminders</h2>
        </div>
        <div className="settings-card">
          <div className="settings-row">
            <div className="settings-row-text">
              <p className="settings-label">Browser notifications</p>
              <p className="settings-desc">{permissionLabel}</p>
            </div>
            {notificationPermission === 'granted' ? (
              <button type="button" className="btn-secondary" onClick={onTestNotification}>
                <Bell size={14} /> Test
              </button>
            ) : notificationPermission === 'default' ? (
              <button type="button" className="btn-secondary" onClick={onRequestNotifications}>
                Enable
              </button>
            ) : null}
          </div>
          <div className="settings-row">
            <div className="settings-row-text">
              <p className="settings-label">Native phone alarms</p>
              <p className="settings-desc">
                Tap any activity → <strong>Calendar</strong> to save an <code>.ics</code> event so
                your phone rings even when the browser is closed.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="section-group">
        <div className="section-header">
          <h2 className="section-title">Data & Backup</h2>
        </div>
        <div className="settings-card">
          <div className="settings-row">
            <div className="settings-row-text">
              <p className="settings-label">Export backup</p>
              <p className="settings-desc">
                Download your {activities.length} activities as a JSON file.
              </p>
            </div>
            <button type="button" className="btn-secondary" onClick={onExport}>
              <Download size={14} /> Export
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <p className="settings-label">Import backup</p>
              <p className="settings-desc">Restore activities from a saved JSON backup.</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> Import
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <p className="settings-label">Load sample activities</p>
              <p className="settings-desc">Restore helpful starter items to try out the UI.</p>
            </div>
            <button type="button" className="btn-secondary" onClick={onLoadSamples}>
              <RotateCcw size={14} /> Load
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <p className="settings-label">Clear completed</p>
              <p className="settings-desc">Remove {completedCount} finished items from history.</p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              disabled={completedCount === 0}
              onClick={onClearCompleted}
            >
              Clear
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row-text">
              <p className="settings-label">Reset all data</p>
              <p className="settings-desc">Erase all activities stored on this browser.</p>
            </div>
            <button type="button" className="btn-danger-outline" onClick={onResetAll}>
              <Trash2 size={14} /> Reset
            </button>
          </div>
        </div>
      </div>

      <div className="cloud-note-card">
        <div className="cloud-note-icon" aria-hidden="true">
          <Cloud size={18} />
        </div>
        <div className="settings-row-text">
          <p className="settings-label">Local storage mode (ready for Cloud)</p>
          <p className="settings-desc">
            Activities are saved inside this device’s browser right now. The storage layer is
            isolated in <code>activityStore.ts</code> so connecting to NestJS + Firestore on
            Google Cloud later is a clean drop-in upgrade.
          </p>
        </div>
      </div>
    </section>
  );
}
