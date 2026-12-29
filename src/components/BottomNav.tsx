import { CalendarDays, CheckCircle2, Settings } from 'lucide-react';

export type AppTab = 'today' | 'upcoming' | 'settings';

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <div className="bottom-nav-wrap">
      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          id="nav-today"
          className={`nav-item ${activeTab === 'today' ? 'active' : ''}`}
          aria-current={activeTab === 'today' ? 'page' : undefined}
          onClick={() => onChange('today')}
        >
          <CheckCircle2 size={21} strokeWidth={activeTab === 'today' ? 2.4 : 1.9} />
          <span>Today</span>
        </button>

        <button
          type="button"
          id="nav-upcoming"
          className={`nav-item ${activeTab === 'upcoming' ? 'active' : ''}`}
          aria-current={activeTab === 'upcoming' ? 'page' : undefined}
          onClick={() => onChange('upcoming')}
        >
          <CalendarDays size={21} strokeWidth={activeTab === 'upcoming' ? 2.4 : 1.9} />
          <span>Upcoming</span>
        </button>

        <button
          type="button"
          id="nav-settings"
          className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
          aria-current={activeTab === 'settings' ? 'page' : undefined}
          onClick={() => onChange('settings')}
        >
          <Settings size={21} strokeWidth={activeTab === 'settings' ? 2.4 : 1.9} />
          <span>Settings</span>
        </button>
      </nav>
    </div>
  );
}
