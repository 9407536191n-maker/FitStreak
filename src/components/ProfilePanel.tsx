import { useState } from 'react';
import { Award, Check, Copy, LogOut, Printer, User } from 'lucide-react';
import { BodyProfile, UserGoals, UserSession } from '../types/activity';
import { PersonalRecords, StreakStats, WeeklyStats } from '../utils/analytics';

interface ProfilePanelProps {
  session: UserSession;
  profile: BodyProfile;
  goals: UserGoals;
  stats: WeeklyStats;
  streaks: StreakStats;
  records: PersonalRecords;
  onUpdateProfile: (next: BodyProfile) => void;
  onUpdateGoals: (next: UserGoals) => void;
  onLogout: () => void;
}

const WEEKDAYS = [
  { idx: 0, label: 'Sun' },
  { idx: 1, label: 'Mon' },
  { idx: 2, label: 'Tue' },
  { idx: 3, label: 'Wed' },
  { idx: 4, label: 'Thu' },
  { idx: 5, label: 'Fri' },
  { idx: 6, label: 'Sat' },
];

export function ProfilePanel({
  session,
  profile,
  goals,
  stats,
  streaks,
  records,
  onUpdateProfile,
  onUpdateGoals,
  onLogout,
}: ProfilePanelProps) {
  const [weightInput, setWeightInput] = useState(String(profile.weightKg));
  const [heightInput, setHeightInput] = useState(String(profile.heightCm));
  const [waterGoalInput, setWaterGoalInput] = useState(String(goals.dailyWaterMl));
  const [stepsGoalInput, setStepsGoalInput] = useState(String(goals.dailySteps));
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const heightM = profile.heightCm / 100;
  const bmi = heightM > 0 ? Number((profile.weightKg / (heightM * heightM)).toFixed(1)) : 0;
  const bmiCategory =
    bmi < 18.5
      ? 'Underweight range'
      : bmi < 25
        ? 'Healthy range'
        : bmi < 30
          ? 'Overweight range'
          : 'Higher BMI range';

  const weeklyGrade =
    stats.rawPercent >= 100
      ? 'A+'
      : stats.rawPercent >= 80
        ? 'A'
        : stats.rawPercent >= 60
          ? 'B'
          : stats.rawPercent >= 35
            ? 'C'
            : 'Start';

  function toggleRestDay(dayIdx: number) {
    const exists = profile.restDays.includes(dayIdx);
    const nextRestDays = exists
      ? profile.restDays.filter((d) => d !== dayIdx)
      : [...profile.restDays, dayIdx].sort((a, b) => a - b);
    onUpdateProfile({ ...profile, restDays: nextRestDays });
  }

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const w = Math.max(25, Math.min(250, Number(weightInput) || profile.weightKg));
    const h = Math.max(100, Math.min(240, Number(heightInput) || profile.heightCm));
    const water = Math.max(500, Math.min(8000, Math.round(Number(waterGoalInput) || goals.dailyWaterMl)));
    const steps = Math.max(1000, Math.min(50000, Math.round(Number(stepsGoalInput) || goals.dailySteps)));

    onUpdateProfile({ ...profile, weightKg: w, heightCm: h });
    onUpdateGoals({ ...goals, dailyWaterMl: water, dailySteps: steps });
    setSavedFeedback('Profile metrics and wellness targets saved.');
    window.setTimeout(() => setSavedFeedback(null), 2600);
  }

  function handleCopyReport() {
    const topAct = stats.minutesByActivity7d[0]?.activity ?? 'None yet';
    const text = [
      `FitStreak Weekly Report — ${session.name}`,
      `Weekly Grade: ${weeklyGrade} (${stats.rawPercent}% of ${goals.weeklyMinutes}-min target)`,
      `Last 7 Days: ${stats.totalMinutes} active min · ${stats.activeDays}/7 active days · ${stats.totalCalories} kcal est.`,
      `Top Activity: ${topAct} · Current Streak: ${streaks.currentStreak} day(s)`,
    ].join('\n');

    navigator.clipboard?.writeText(text).then(() => {
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2200);
    });
  }

  return (
    <div className="space-y-6">
      {/* Account & Logout Card */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <User className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-white truncate">
              {session.name}
            </h2>
            <p className="text-xs text-zinc-400 truncate">
              {session.email} · {session.isGuest ? 'Guest Demo Workspace' : 'Registered Student Account'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm font-medium hover:bg-rose-500/20 hover:text-rose-200 transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Log Out</span>
        </button>
      </section>

      {/* Personal Records Hall of Fame */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Award className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Personal Records (All Time)
            </h3>
            <p className="text-xs text-zinc-400">
              Your top milestones calculated across all saved sessions
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-black p-4">
            <p className="text-xs text-zinc-500">Longest Session</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">
              {records.longestSession ? `${records.longestSession.minutes} min` : '—'}
            </p>
            <p className="mt-1 text-xs text-zinc-400 truncate">
              {records.longestSession ? records.longestSession.activity : 'No sessions yet'}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-black p-4">
            <p className="text-xs text-zinc-500">Best 7-Day Volume</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">
              {records.bestWeekMinutes} min
            </p>
            <p className="mt-1 text-xs text-zinc-400">Peak rolling week</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-black p-4">
            <p className="text-xs text-zinc-500">Most Active Single Day</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">
              {records.highestEnergyDayMinutes} min
            </p>
            <p className="mt-1 text-xs text-zinc-400">Single-day record</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-black p-4">
            <p className="text-xs text-zinc-500">All-Time Burn</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">
              {records.totalAllTimeCalories.toLocaleString()} kcal
            </p>
            <p className="mt-1 text-xs text-zinc-400 tabular-nums">
              {records.totalAllTimeMinutes} total min
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Body Metrics, Calorie Weight & Rest Day Planner */}
        <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Body Metrics, Daily Targets &amp; Rest Days
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Used for accurate MET calorie estimation &amp; rest-day alerts
            </p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-weight" className="block text-xs font-medium text-zinc-300">
                  Weight (kg)
                </label>
                <input
                  id="prof-weight"
                  type="number"
                  min={25}
                  max={250}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-lg border border-zinc-800 bg-black text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="prof-height" className="block text-xs font-medium text-zinc-300">
                  Height (cm)
                </label>
                <input
                  id="prof-height"
                  type="number"
                  min={100}
                  max={240}
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-lg border border-zinc-800 bg-black text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-black px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="text-zinc-400">Reference BMI</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {bmi} · <span className="font-sans font-normal text-emerald-400">{bmiCategory}</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-water" className="block text-xs font-medium text-zinc-300">
                  Daily Water Goal (ml)
                </label>
                <input
                  id="prof-water"
                  type="number"
                  min={500}
                  max={8000}
                  step={250}
                  value={waterGoalInput}
                  onChange={(e) => setWaterGoalInput(e.target.value)}
                  className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-lg border border-zinc-800 bg-black text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="prof-steps" className="block text-xs font-medium text-zinc-300">
                  Daily Steps Goal
                </label>
                <input
                  id="prof-steps"
                  type="number"
                  min={1000}
                  max={50000}
                  step={500}
                  value={stepsGoalInput}
                  onChange={(e) => setStepsGoalInput(e.target.value)}
                  className="mt-1 w-full min-h-[42px] px-3 py-2 rounded-lg border border-zinc-800 bg-black text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {savedFeedback && (
              <p className="text-xs font-medium text-emerald-400">{savedFeedback}</p>
            )}

            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition-colors"
            >
              Save Metrics &amp; Goals
            </button>
          </form>

          {/* Planned Rest Days */}
          <div className="pt-3 border-t border-zinc-800 space-y-2.5">
            <div>
              <p className="text-xs font-semibold text-zinc-200">Planned Recovery / Rest Days</p>
              <p className="text-[11px] text-zinc-500">
                Smart alerts adjust gently on your scheduled rest days
              </p>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((day) => {
                const selected = profile.restDays.includes(day.idx);
                return (
                  <button
                    key={day.idx}
                    type="button"
                    onClick={() => toggleRestDay(day.idx)}
                    aria-pressed={selected}
                    className={`min-h-[38px] rounded-lg border text-xs font-medium transition-colors ${
                      selected
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-zinc-800 bg-black text-zinc-400 hover:bg-zinc-900'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Weekly Report Card */}
        <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Weekly Report Card
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Shareable 7-day movement summary for {session.name}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-zinc-500">Consistency Grade</p>
                <p className="font-display text-2xl font-bold text-emerald-400">{weeklyGrade}</p>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-black p-4 space-y-2.5 text-sm">
              <div className="flex justify-between py-1 border-b border-zinc-900">
                <span className="text-zinc-400">Active Minutes (7d)</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {stats.totalMinutes} / {goals.weeklyMinutes} min
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-900">
                <span className="text-zinc-400">Active Days</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {stats.activeDays} / 7 days
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-900">
                <span className="text-zinc-400">Estimated Calories Burned</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {stats.totalCalories.toLocaleString()} kcal
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-900">
                <span className="text-zinc-400">Top Activity</span>
                <span className="font-medium text-white">
                  {stats.minutesByActivity7d[0]?.activity ?? '—'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-400">Current Streak</span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {streaks.currentStreak} day{streaks.currentStreak === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition-colors"
            >
              {copiedReport ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Copied Report</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy Weekly Summary</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Report</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
