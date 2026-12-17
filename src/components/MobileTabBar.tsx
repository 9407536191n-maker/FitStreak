import { HeartPulse, History, LayoutDashboard, Timer, User } from 'lucide-react';
import { AppView } from './Header';

interface MobileTabBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
}

const TABS: { id: AppView; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'history', label: 'History', Icon: History },
  { id: 'timer', label: 'Timer', Icon: Timer },
  { id: 'wellness', label: 'Wellness', Icon: HeartPulse },
  { id: 'profile', label: 'Profile', Icon: User },
];

export function MobileTabBar({ activeView, onChangeView }: MobileTabBarProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800"
    >
      <div className="grid grid-cols-5 h-14">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeView(id)}
              className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${
                isActive ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
