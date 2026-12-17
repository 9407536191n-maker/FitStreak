import { CheckCircle2, Flame, Trophy } from 'lucide-react';
import { MilestoneItem, StreakStats } from '../utils/analytics';

interface MilestonesPanelProps {
  streaks: StreakStats;
  milestones: MilestoneItem[];
}

export function MilestonesPanel({ streaks, milestones }: MilestonesPanelProps) {
  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  return (
    <div className="space-y-6">
      {/* Streak Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Current Streak</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {streaks.currentStreak} day{streaks.currentStreak === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Longest Streak</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {streaks.longestStreak} day{streaks.longestStreak === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Milestones Unlocked</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {unlockedCount} / {milestones.length}
            </p>
          </div>
        </div>
      </section>

      {/* Milestone Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {milestones.map((item) => {
          const pct = Math.min(100, Math.round((item.current / item.target) * 100));
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                item.unlocked
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <span
                    className={`text-xs font-semibold ${
                      item.unlocked ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {item.unlocked ? 'Unlocked' : 'In progress'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>
                    {item.current} / {item.target} {item.unit}
                  </span>
                  <span className="font-mono font-medium text-slate-700">{pct}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.unlocked ? 'bg-emerald-600' : 'bg-slate-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
