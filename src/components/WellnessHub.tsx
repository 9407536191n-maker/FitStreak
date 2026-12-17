import { useState } from 'react';
import {
  CheckSquare,
  Droplets,
  Footprints,
  Minus,
  Moon,
  Plus,
  Square,
  Target,
} from 'lucide-react';
import {
  DailyWellnessLog,
  ENERGY_LABELS,
  EnergyRating,
  STRETCH_CHECKLIST_ITEMS,
  UserGoals,
} from '../types/activity';
import { ChallengeItem, MilestoneItem, StreakStats } from '../utils/analytics';
import { MilestonesPanel } from './MilestonesPanel';

interface WellnessHubProps {
  todayWellness: DailyWellnessLog;
  goals: UserGoals;
  challenges: ChallengeItem[];
  streaks: StreakStats;
  milestones: MilestoneItem[];
  onUpdateWellness: (updated: DailyWellnessLog) => void;
}

const FOCUS_LEVELS: EnergyRating[] = [1, 2, 3, 4, 5];

export function WellnessHub({
  todayWellness,
  goals,
  challenges,
  streaks,
  milestones,
  onUpdateWellness,
}: WellnessHubProps) {
  const [customStepsInput, setCustomStepsInput] = useState('');

  const waterPct = Math.min(100, Math.round((todayWellness.waterMl / goals.dailyWaterMl) * 100));
  const stepsPct = Math.min(100, Math.round((todayWellness.steps / goals.dailySteps) * 100));
  const approxDistanceKm = (todayWellness.steps * 0.00075).toFixed(2);

  function adjustWater(deltaMl: number) {
    onUpdateWellness({
      ...todayWellness,
      waterMl: Math.max(0, Math.min(10000, todayWellness.waterMl + deltaMl)),
    });
  }

  function adjustSteps(deltaSteps: number) {
    onUpdateWellness({
      ...todayWellness,
      steps: Math.max(0, Math.min(100000, todayWellness.steps + deltaSteps)),
    });
  }

  function handleSetCustomSteps(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(customStepsInput.trim());
    if (!Number.isFinite(num) || num < 0 || num > 100000) return;
    onUpdateWellness({
      ...todayWellness,
      steps: Math.round(num),
    });
    setCustomStepsInput('');
  }

  function toggleStretch(id: string) {
    const exists = todayWellness.completedStretches.includes(id);
    const next = exists
      ? todayWellness.completedStretches.filter((item) => item !== id)
      : [...todayWellness.completedStretches, id];
    onUpdateWellness({
      ...todayWellness,
      completedStretches: next,
    });
  }

  return (
    <div className="space-y-8">
      {/* Row 1: Hydration & Step Counter */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Hydration Tracker */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
                <Droplets className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Daily Hydration
                </h2>
                <p className="text-xs text-zinc-400">
                  Target: {goals.dailyWaterMl.toLocaleString()} ml ({Math.round(goals.dailyWaterMl / 250)} glasses)
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-sky-400 tabular-nums">
              {waterPct}%
            </span>
          </div>

          <div>
            <p className="font-display text-3xl font-bold text-white tabular-nums">
              {todayWellness.waterMl.toLocaleString()}{' '}
              <span className="text-sm font-medium text-zinc-400">
                / {goals.dailyWaterMl.toLocaleString()} ml
              </span>
            </p>
            <div className="mt-3 w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={() => adjustWater(-250)}
              disabled={todayWellness.waterMl === 0}
              className="inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>250 ml</span>
            </button>
            <button
              type="button"
              onClick={() => adjustWater(250)}
              className="inline-flex items-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-500"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+1 Glass (250 ml)</span>
            </button>
            <button
              type="button"
              onClick={() => adjustWater(500)}
              className="inline-flex items-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+1 Bottle (500 ml)</span>
            </button>
          </div>
        </div>

        {/* Daily Steps & Distance Estimator */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <Footprints className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Daily Steps &amp; Distance
                </h2>
                <p className="text-xs text-zinc-400 tabular-nums">
                  Est. distance: {approxDistanceKm} km · Target: {goals.dailySteps.toLocaleString()} steps
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
              {stepsPct}%
            </span>
          </div>

          <div>
            <p className="font-display text-3xl font-bold text-white tabular-nums">
              {todayWellness.steps.toLocaleString()}{' '}
              <span className="text-sm font-medium text-zinc-400">steps</span>
            </p>
            <div className="mt-3 w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${stepsPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustSteps(1000)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
              >
                +1,000
              </button>
              <button
                type="button"
                onClick={() => adjustSteps(2500)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                +2,500
              </button>
            </div>
            <form onSubmit={handleSetCustomSteps} className="flex items-center gap-2 flex-1">
              <label htmlFor="custom-steps" className="sr-only">
                Set exact step count
              </label>
              <input
                id="custom-steps"
                type="number"
                min={0}
                max={100000}
                placeholder="Set total steps"
                value={customStepsInput}
                onChange={(e) => setCustomStepsInput(e.target.value)}
                className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-black text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                Set
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Row 2: Post-Study Stretch Checklist + Sleep & Focus Check-In */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Post-Study Stretch & Posture Checklist */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Post-Study Posture &amp; Stretch Breaks
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Quick desk mobility resets between tuition &amp; screen hours
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
              {todayWellness.completedStretches.length}/{STRETCH_CHECKLIST_ITEMS.length} done
            </span>
          </div>

          <div className="divide-y divide-zinc-800/80">
            {STRETCH_CHECKLIST_ITEMS.map((item) => {
              const checked = todayWellness.completedStretches.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleStretch(item.id)}
                  className="w-full min-h-[48px] py-3 flex items-center justify-between gap-3 text-left hover:bg-zinc-900/60 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
                    ) : (
                      <Square className="w-5 h-5 text-zinc-600 shrink-0" aria-hidden="true" />
                    )}
                    <span
                      className={`text-sm font-medium truncate ${
                        checked ? 'line-through text-zinc-500' : 'text-zinc-100'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-zinc-500 shrink-0">{item.duration}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sleep & Study Focus Check-In */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 shrink-0">
              <Moon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Sleep &amp; Study Focus Log
              </h3>
              <p className="text-xs text-zinc-400">
                Track recovery hours alongside daily movement
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sleep-slider" className="font-medium text-zinc-300">
                Last Night’s Sleep
              </label>
              <span className="font-mono text-sm font-semibold text-white tabular-nums">
                {todayWellness.sleepHours.toFixed(1)} hrs
              </span>
            </div>
            <input
              id="sleep-slider"
              type="range"
              min={3}
              max={12}
              step={0.5}
              value={todayWellness.sleepHours}
              onChange={(e) =>
                onUpdateWellness({
                  ...todayWellness,
                  sleepHours: Number(e.target.value),
                })
              }
              className="w-full accent-emerald-500"
            />
            <div className="flex justify-between text-[11px] text-zinc-500">
              <span>3 hrs</span>
              <span>Recommended: 7–9 hrs</span>
              <span>12 hrs</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">
              Study Focus &amp; Mood Today (1–5)
            </span>
            <div className="grid grid-cols-5 gap-2">
              {FOCUS_LEVELS.map((lvl) => {
                const active = todayWellness.focusRating === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      onUpdateWellness({
                        ...todayWellness,
                        focusRating: lvl,
                      })
                    }
                    className={`min-h-[46px] px-1 py-1.5 rounded-lg border flex flex-col items-center justify-center transition-colors ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-zinc-800 bg-black text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="font-mono text-sm font-semibold tabular-nums">{lvl}</span>
                    <span className="text-[10px] truncate max-w-full">{ENERGY_LABELS[lvl]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Row 3: Weekly Challenges */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Target className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Active Weekly Challenges
            </h3>
            <p className="text-xs text-zinc-400">
              Automatically tracked from your logged activities and hydration
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {challenges.map((chg) => {
            const pct = Math.min(100, Math.round((chg.current / chg.target) * 100));
            return (
              <div
                key={chg.id}
                className={`rounded-xl border p-4 space-y-3 ${
                  chg.completed
                    ? 'border-emerald-500/40 bg-emerald-950/25'
                    : 'border-zinc-800 bg-black'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-white">{chg.title}</h4>
                  <span
                    className={`text-xs font-semibold ${
                      chg.completed ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  >
                    {chg.completed ? 'Completed' : `${pct}%`}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{chg.description}</p>
                <div className="space-y-1">
                  <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        chg.completed ? 'bg-emerald-500' : 'bg-zinc-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-mono text-zinc-500 tabular-nums">
                    {chg.current.toLocaleString()} / {chg.target.toLocaleString()} {chg.unit}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 4: Streaks & Milestones */}
      <MilestonesPanel streaks={streaks} milestones={milestones} />
    </div>
  );
}
