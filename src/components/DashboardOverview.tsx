import { useState } from 'react';
import { Check, Droplets, Flame, Footprints, Pencil, Plus, TrendingDown, TrendingUp, X } from 'lucide-react';
import { DailyWellnessLog, UserGoals } from '../types/activity';
import { HeatmapDay, StreakStats, WeeklyStats } from '../utils/analytics';
import { validateWeeklyGoal } from '../utils/validation';

interface DashboardOverviewProps {
  stats: WeeklyStats;
  streaks: StreakStats;
  heatmapWeeks: HeatmapDay[][];
  goals: UserGoals;
  todayWellness: DailyWellnessLog;
  onUpdateGoals: (newGoals: UserGoals) => void;
  onOpenAddModal: (presetDate?: string) => void;
  onOpenWellness: () => void;
}

function DeltaLabel({ delta, unit }: { delta: number; unit: string }) {
  if (delta === 0) {
    return <span className="text-zinc-500">Same as prior 7d</span>;
  }
  const positive = delta > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 font-medium tabular-nums ${
        positive ? 'text-emerald-400' : 'text-amber-400'
      }`}
    >
      {positive ? (
        <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
      ) : (
        <TrendingDown className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      <span>
        {positive ? `+${delta}` : delta} {unit} vs prior 7d
      </span>
    </span>
  );
}

export function DashboardOverview({
  stats,
  streaks,
  heatmapWeeks,
  goals,
  todayWellness,
  onUpdateGoals,
  onOpenAddModal,
  onOpenWellness,
}: DashboardOverviewProps) {
  const [chartScope, setChartScope] = useState<'7d' | 'all'>('7d');
  const [chartMetric, setChartMetric] = useState<'minutes' | 'energy'>('minutes');
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalMinutesInput, setGoalMinutesInput] = useState(String(goals.weeklyMinutes));
  const [goalDaysInput, setGoalDaysInput] = useState(String(goals.weeklyDays));
  const [goalError, setGoalError] = useState<string | null>(null);
  const [selectedHeatmapDay, setSelectedHeatmapDay] = useState<HeatmapDay | null>(null);

  const activityChartData =
    chartScope === '7d' ? stats.minutesByActivity7d : stats.minutesByActivityAll;
  const sortedActivityData =
    chartMetric === 'energy'
      ? [...activityChartData].sort((a, b) => b.avgEnergy - a.avgEnergy)
      : activityChartData;

  const maxActivityMinutes =
    activityChartData.length > 0
      ? Math.max(...activityChartData.map((item) => item.minutes))
      : 1;

  const dailyGoalGuide = Math.round(goals.weeklyMinutes / 7);
  const maxDailyMinutes = Math.max(
    dailyGoalGuide,
    ...stats.dailyBreakdown.map((d) => d.minutes),
    30
  );

  function startEditingGoal() {
    setGoalMinutesInput(String(goals.weeklyMinutes));
    setGoalDaysInput(String(goals.weeklyDays));
    setGoalError(null);
    setIsEditingGoal(true);
  }

  function handleGoalSave(e: React.FormEvent) {
    e.preventDefault();
    const check = validateWeeklyGoal(goalMinutesInput, goalDaysInput);
    if (!check.valid || check.minutes === undefined || check.days === undefined) {
      setGoalError(check.error ?? 'Invalid goal.');
      return;
    }
    onUpdateGoals({
      ...goals,
      weeklyMinutes: check.minutes,
      weeklyDays: check.days,
    });
    setIsEditingGoal(false);
    setGoalError(null);
  }

  const totalIntensityMinutes = stats.intensityMix7d.reduce((s, i) => s + i.minutes, 0);

  return (
    <div className="space-y-6">
      {/* Weekly Goal Progress Anchor */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-zinc-400">
              Last 7 days · Weekly active-minutes &amp; consistency targets
            </p>
            <div className="mt-1 flex items-baseline gap-2.5 flex-wrap">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                {stats.totalMinutes}{' '}
                <span className="text-base font-medium text-zinc-400">
                  / {goals.weeklyMinutes} min
                </span>
              </h2>
              <span className="text-sm font-semibold text-emerald-400 tabular-nums">
                {stats.rawPercent}% complete
              </span>
              <span className="text-zinc-700" aria-hidden="true">·</span>
              <span className="text-xs font-medium text-zinc-400 tabular-nums">
                {stats.activeDays} of {goals.weeklyDays} active days goal
              </span>
            </div>
          </div>

          {!isEditingGoal ? (
            <button
              type="button"
              onClick={startEditingGoal}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto min-h-[40px] px-3.5 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-sm font-medium text-zinc-200 hover:bg-zinc-800 hover:text-white transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit Targets</span>
            </button>
          ) : (
            <form onSubmit={handleGoalSave} className="flex flex-col items-start sm:items-end gap-1.5">
              <div className="flex items-center flex-wrap gap-2">
                <label htmlFor="weekly-goal-input" className="text-xs text-zinc-400">
                  Min/wk
                </label>
                <input
                  id="weekly-goal-input"
                  type="number"
                  min={15}
                  max={10080}
                  step={5}
                  value={goalMinutesInput}
                  onChange={(e) => {
                    setGoalMinutesInput(e.target.value);
                    if (goalError) setGoalError(null);
                  }}
                  className="w-24 min-h-[40px] px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-black text-sm font-mono tabular-nums text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
                <label htmlFor="weekly-days-input" className="text-xs text-zinc-400">
                  Days/wk
                </label>
                <input
                  id="weekly-days-input"
                  type="number"
                  min={1}
                  max={7}
                  value={goalDaysInput}
                  onChange={(e) => {
                    setGoalDaysInput(e.target.value);
                    if (goalError) setGoalError(null);
                  }}
                  className="w-16 min-h-[40px] px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-black text-sm font-mono tabular-nums text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
                <button
                  type="submit"
                  aria-label="Save weekly targets"
                  className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] px-3 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingGoal(false);
                    setGoalError(null);
                  }}
                  aria-label="Cancel editing targets"
                  className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] px-3 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {goalError && (
                <p className="text-xs text-rose-400" role="alert">
                  {goalError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Accessible Progress Bar */}
        <div className="mt-4">
          <div
            role="progressbar"
            aria-valuenow={stats.totalMinutes}
            aria-valuemin={0}
            aria-valuemax={goals.weeklyMinutes}
            aria-label="Weekly active minutes goal progress"
            className="w-full h-3 bg-zinc-900 rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${stats.progressPercent}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 tabular-nums">
            <span>
              {stats.goalMet
                ? `Goal achieved (+${stats.totalMinutes - goals.weeklyMinutes} min surplus)`
                : `${stats.remainingMinutes} min remaining to hit target`}
            </span>
            <span>Daily pace: ~{dailyGoalGuide} min/day · Est. {stats.totalCalories} kcal burned</span>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="Weekly key metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-400">Active Minutes (7d)</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {stats.totalMinutes}
            <span className="ml-1 text-sm font-medium text-zinc-400">min</span>
          </p>
          <p className="mt-1.5 text-xs">
            <DeltaLabel delta={stats.minutesDelta} unit="min" />
          </p>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-400">Active Days (7d)</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {stats.activeDays}
            <span className="ml-1 text-sm font-medium text-zinc-400">/ 7 days</span>
          </p>
          <p className="mt-1.5 text-xs">
            <DeltaLabel delta={stats.activeDaysDelta} unit="days" />
          </p>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-400">Goal Remaining</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {stats.remainingMinutes === 0 ? (
              <span className="text-emerald-400">Done</span>
            ) : (
              <>
                {stats.remainingMinutes}
                <span className="ml-1 text-sm font-medium text-zinc-400">min</span>
              </>
            )}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
            Streak: {streaks.currentStreak}d current · {streaks.longestStreak}d best
          </p>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-400">Avg Energy After</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {stats.avgEnergy !== null ? (
              <>
                {stats.avgEnergy}
                <span className="ml-1 text-sm font-medium text-zinc-400">/ 5</span>
              </>
            ) : (
              <span className="text-zinc-600">—</span>
            )}
          </p>
          <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
            {stats.avgEnergy !== null && stats.prevWeekAvgEnergy !== null
              ? `Prior 7d avg: ${stats.prevWeekAvgEnergy}/5`
              : stats.avgEnergy !== null
                ? `${stats.sessionsCount} session${stats.sessionsCount === 1 ? '' : 's'} rated`
                : 'Log a session to rate'}
          </p>
        </div>
      </section>

      {/* Today's Wellness Snapshot Strip */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center flex-wrap gap-x-6 gap-y-2 text-xs">
          <div className="flex items-center gap-2 text-zinc-300 tabular-nums">
            <Droplets className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            <span>
              Water:{' '}
              <strong className="text-white font-mono">
                {todayWellness.waterMl.toLocaleString()}
              </strong>{' '}
              / {goals.dailyWaterMl.toLocaleString()} ml
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-300 tabular-nums">
            <Footprints className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>
              Steps:{' '}
              <strong className="text-white font-mono">
                {todayWellness.steps.toLocaleString()}
              </strong>{' '}
              / {goals.dailySteps.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-300 tabular-nums">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              7d Calories:{' '}
              <strong className="text-white font-mono">
                {stats.totalCalories.toLocaleString()}
              </strong>{' '}
              kcal
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWellness}
          className="self-start sm:self-auto text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 whitespace-nowrap shrink-0"
        >
          Open Wellness Hub
        </button>
      </section>

      {/* Primary Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Minutes & Energy by Activity Type Chart */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                {chartMetric === 'minutes'
                  ? 'Minutes by Activity Type'
                  : 'Energy Boost by Activity'}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {chartMetric === 'minutes'
                  ? 'Volume, calories, and share across movement types'
                  : 'Average post-activity energy rating (1–5)'}
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <div className="flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChartMetric('minutes')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    chartMetric === 'minutes'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Minutes
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('energy')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    chartMetric === 'energy'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Energy
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setChartScope('7d')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    chartScope === '7d'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  7d
                </button>
                <button
                  type="button"
                  onClick={() => setChartScope('all')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    chartScope === 'all'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  All
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5 flex-1">
            {sortedActivityData.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-zinc-200">
                  No activity data in this window
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Record a walk, cycle, or sport session to see your category breakdown.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAddModal()}
                  className="mt-4 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-500 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Log First Entry</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3.5" role="img" aria-label="Activity breakdown chart">
                {sortedActivityData.map((item) => {
                  const widthPct =
                    chartMetric === 'minutes'
                      ? Math.max(4, Math.round((item.minutes / maxActivityMinutes) * 100))
                      : Math.max(10, Math.round((item.avgEnergy / 5) * 100));

                  return (
                    <div key={item.activity} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-zinc-100 truncate">
                            {item.activity}
                          </span>
                          <span className="text-zinc-600" aria-hidden="true">·</span>
                          <span className="text-zinc-400 tabular-nums shrink-0">
                            {item.calories} kcal
                          </span>
                        </div>
                        <span className="font-mono font-medium text-white tabular-nums shrink-0">
                          {chartMetric === 'minutes'
                            ? `${item.minutes} min (${item.percentage}%)`
                            : `${item.avgEnergy} / 5 energy`}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {totalIntensityMinutes > 0 && (
            <div className="mt-6 pt-4 border-t border-zinc-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-300">7-Day Intensity Mix</span>
                <span className="text-zinc-400 tabular-nums">
                  {stats.intensityMix7d
                    .filter((i) => i.minutes > 0)
                    .map((i) => `${i.level} ${i.percentage}%`)
                    .join(' · ')}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden flex">
                {stats.intensityMix7d.map((seg) => {
                  if (seg.minutes === 0) return null;
                  const color =
                    seg.level === 'Light'
                      ? 'bg-emerald-300/80'
                      : seg.level === 'Moderate'
                        ? 'bg-emerald-500'
                        : 'bg-emerald-700';
                  return (
                    <div
                      key={seg.level}
                      className={`${color} h-full transition-all duration-300`}
                      style={{ width: `${seg.percentage}%` }}
                      title={`${seg.level}: ${seg.minutes} min (${seg.percentage}%)`}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 7-Day Daily Movement Chart */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Daily Movement (Last 7 Days)
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Tap any day to log activity for that date
              </p>
            </div>
            <span className="text-xs text-zinc-400 tabular-nums shrink-0">
              Pace: {dailyGoalGuide} min/day
            </span>
          </div>

          <div className="mt-6 flex-1 flex flex-col justify-end">
            <div className="relative h-48 flex items-end justify-between gap-2 sm:gap-3 pt-6">
              <div
                aria-hidden="true"
                className="absolute left-0 right-0 border-t border-dashed border-zinc-700 pointer-events-none"
                style={{
                  bottom: `${Math.min(95, Math.round((dailyGoalGuide / maxDailyMinutes) * 100))}%`,
                }}
              />

              {stats.dailyBreakdown.map((day) => {
                const heightPct =
                  day.minutes > 0
                    ? Math.max(10, Math.round((day.minutes / maxDailyMinutes) * 100))
                    : 0;

                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => onOpenAddModal(day.date)}
                    title={`${day.shortDate}: ${day.minutes} active minutes (${day.calories} kcal). Click to log for this date.`}
                    className="group flex-1 h-full flex flex-col items-center justify-end gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg py-1"
                  >
                    <span className="text-[11px] font-mono font-medium text-zinc-300 tabular-nums h-4">
                      {day.minutes > 0 ? `${day.minutes}` : ''}
                    </span>
                    <div className="w-full max-w-[38px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-200 ${
                          day.minutes > 0
                            ? day.isToday
                              ? 'bg-emerald-500 group-hover:bg-emerald-400'
                              : 'bg-emerald-600/85 group-hover:bg-emerald-500'
                            : day.isPlannedRestDay
                              ? 'h-1.5 bg-zinc-700 group-hover:bg-zinc-600'
                              : 'h-1.5 bg-zinc-800 group-hover:bg-zinc-700'
                        }`}
                        style={day.minutes > 0 ? { height: `${heightPct}%` } : undefined}
                      />
                    </div>
                    <div className="text-center leading-tight">
                      <p
                        className={`text-[11px] font-medium ${
                          day.isToday ? 'text-emerald-400 font-semibold' : 'text-zinc-400'
                        }`}
                      >
                        {day.isToday ? 'Today' : day.weekday}
                      </p>
                      <p className="text-[10px] text-zinc-600 tabular-nums hidden sm:block">
                        {day.shortDate}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 12-Week Consistency Heatmap */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              12-Week Consistency Heatmap
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Select any day square to inspect movement or log an entry
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span>Less</span>
            <span className="w-3 h-3 rounded-xs bg-zinc-900 border border-zinc-800" aria-hidden="true" />
            <span className="w-3 h-3 rounded-xs bg-emerald-900" aria-hidden="true" />
            <span className="w-3 h-3 rounded-xs bg-emerald-600" aria-hidden="true" />
            <span className="w-3 h-3 rounded-xs bg-emerald-400" aria-hidden="true" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-grid grid-flow-col auto-cols-max gap-1.5 min-w-full sm:min-w-0">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                {week.map((day) => {
                  const isSelected = selectedHeatmapDay?.date === day.date;
                  const tierClass =
                    day.tier === 0
                      ? 'bg-zinc-900 border border-zinc-800 hover:border-zinc-600'
                      : day.tier === 1
                        ? 'bg-emerald-900 hover:bg-emerald-800'
                        : day.tier === 2
                          ? 'bg-emerald-600 hover:bg-emerald-500'
                          : 'bg-emerald-400 hover:bg-emerald-300';

                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedHeatmapDay(day)}
                      aria-label={`${day.shortDate}: ${day.minutes} minutes`}
                      title={`${day.shortDate} (${day.weekday}): ${day.minutes} min`}
                      className={`w-5 h-5 sm:w-6 sm:h-6 rounded-sm transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${tierClass} ${
                        isSelected
                          ? 'ring-2 ring-white ring-offset-1 ring-offset-black scale-105'
                          : day.isToday
                            ? 'ring-1 ring-emerald-400'
                            : ''
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {selectedHeatmapDay && (
          <div className="pt-3 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="text-zinc-300">
              <span className="font-semibold text-white">
                {selectedHeatmapDay.weekday}, {selectedHeatmapDay.shortDate} ({selectedHeatmapDay.date})
              </span>
              <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
              <span className="font-mono font-medium text-emerald-400 tabular-nums">
                {selectedHeatmapDay.minutes} min
              </span>
              {selectedHeatmapDay.activities.length > 0 && (
                <>
                  <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
                  <span className="text-zinc-400">
                    {selectedHeatmapDay.activities.join(', ')}
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenAddModal(selectedHeatmapDay.date)}
              className="self-start sm:self-auto font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
            >
              Log activity on {selectedHeatmapDay.shortDate}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
