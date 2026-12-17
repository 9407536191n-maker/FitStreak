import {
  ActivityEntry,
  ActivityType,
  BodyProfile,
  DailyWellnessLog,
  estimateCalories,
  FilterState,
  getActivityColor,
  IntensityLevel,
  UserGoals,
} from '../types/activity';
import {
  addDaysISO,
  diffDaysISO,
  formatMonthDay,
  formatShortWeekday,
  getLastNDaysISO,
  getTodayISO,
  parseLocalISO,
} from './dateUtils';

export interface ActivityBreakdownItem {
  activity: ActivityType;
  minutes: number;
  calories: number;
  sessions: number;
  percentage: number;
  avgEnergy: number;
  color: string;
}

export interface DailyBreakdownItem {
  date: string;
  weekday: string;
  shortDate: string;
  minutes: number;
  calories: number;
  sessions: number;
  isToday: boolean;
  isPlannedRestDay: boolean;
}

export interface IntensityBreakdownItem {
  level: IntensityLevel;
  minutes: number;
  percentage: number;
}

export interface HeatmapDay {
  date: string;
  shortDate: string;
  weekday: string;
  minutes: number;
  sessions: number;
  tier: 0 | 1 | 2 | 3;
  isToday: boolean;
  activities: string[];
}

export interface PersonalRecords {
  longestSession: ActivityEntry | null;
  highestEnergyDayMinutes: number;
  bestWeekMinutes: number;
  totalAllTimeMinutes: number;
  totalAllTimeCalories: number;
}

export interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unit: string;
  completed: boolean;
}

export interface WeeklyStats {
  totalMinutes: number;
  totalCalories: number;
  prevWeekMinutes: number;
  minutesDelta: number;
  activeDays: number;
  prevWeekActiveDays: number;
  activeDaysDelta: number;
  sessionsCount: number;
  avgEnergy: number | null;
  prevWeekAvgEnergy: number | null;
  remainingMinutes: number;
  progressPercent: number;
  rawPercent: number;
  goalMet: boolean;
  daysGoalMet: boolean;
  dailyBreakdown: DailyBreakdownItem[];
  minutesByActivity7d: ActivityBreakdownItem[];
  minutesByActivityAll: ActivityBreakdownItem[];
  intensityMix7d: IntensityBreakdownItem[];
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  daysSinceLastActivity: number | null;
  lastActivityDate: string | null;
}

export interface SmartAlert {
  id: string;
  severity: 'warning' | 'info' | 'success';
  title: string;
  message: string;
  detail?: string;
}

export interface MilestoneItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  current: number;
  target: number;
  unit: string;
}

export function sortEntriesNewestFirst(entries: ActivityEntry[]): ActivityEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    return b.createdAt - a.createdAt;
  });
}

function aggregateByActivity(entries: ActivityEntry[], weightKg: number): ActivityBreakdownItem[] {
  const map = new Map<
    ActivityType,
    { minutes: number; calories: number; sessions: number; energySum: number }
  >();
  let total = 0;

  for (const entry of entries) {
    total += entry.minutes;
    const kcal = estimateCalories(entry.activity, entry.minutes, entry.intensity ?? 'Moderate', weightKg);
    const prev = map.get(entry.activity) ?? { minutes: 0, calories: 0, sessions: 0, energySum: 0 };
    map.set(entry.activity, {
      minutes: prev.minutes + entry.minutes,
      calories: prev.calories + kcal,
      sessions: prev.sessions + 1,
      energySum: prev.energySum + entry.energy,
    });
  }

  return Array.from(map.entries())
    .map(([activity, stats]) => ({
      activity,
      minutes: stats.minutes,
      calories: stats.calories,
      sessions: stats.sessions,
      percentage: total > 0 ? Math.round((stats.minutes / total) * 100) : 0,
      avgEnergy: Number((stats.energySum / stats.sessions).toFixed(1)),
      color: getActivityColor(activity),
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

function computeIntensityMix(entries: ActivityEntry[]): IntensityBreakdownItem[] {
  const levels: IntensityLevel[] = ['Light', 'Moderate', 'Vigorous'];
  const totals = new Map<IntensityLevel, number>([
    ['Light', 0],
    ['Moderate', 0],
    ['Vigorous', 0],
  ]);

  let sum = 0;
  for (const entry of entries) {
    const level = entry.intensity ?? 'Moderate';
    totals.set(level, (totals.get(level) ?? 0) + entry.minutes);
    sum += entry.minutes;
  }

  return levels.map((level) => {
    const mins = totals.get(level) ?? 0;
    return {
      level,
      minutes: mins,
      percentage: sum > 0 ? Math.round((mins / sum) * 100) : 0,
    };
  });
}

export function computeWeeklyStats(
  entries: ActivityEntry[],
  goals: UserGoals,
  profile: BodyProfile,
  todayISO: string = getTodayISO()
): WeeklyStats {
  const weekStartISO = addDaysISO(todayISO, -6);
  const prevWeekStartISO = addDaysISO(todayISO, -13);
  const prevWeekEndISO = addDaysISO(todayISO, -7);

  const weekEntries = entries.filter(
    (entry) => entry.date >= weekStartISO && entry.date <= todayISO
  );
  const prevWeekEntries = entries.filter(
    (entry) => entry.date >= prevWeekStartISO && entry.date <= prevWeekEndISO
  );

  const totalMinutes = weekEntries.reduce((sum, item) => sum + item.minutes, 0);
  const totalCalories = weekEntries.reduce(
    (sum, item) =>
      sum + estimateCalories(item.activity, item.minutes, item.intensity ?? 'Moderate', profile.weightKg),
    0
  );
  const prevWeekMinutes = prevWeekEntries.reduce((sum, item) => sum + item.minutes, 0);
  const minutesDelta = totalMinutes - prevWeekMinutes;

  const activeDays = new Set(weekEntries.filter((e) => e.minutes > 0).map((e) => e.date)).size;
  const prevWeekActiveDays = new Set(
    prevWeekEntries.filter((e) => e.minutes > 0).map((e) => e.date)
  ).size;
  const activeDaysDelta = activeDays - prevWeekActiveDays;

  const sessionsCount = weekEntries.length;
  const avgEnergy =
    sessionsCount > 0
      ? Number(
          (weekEntries.reduce((sum, item) => sum + item.energy, 0) / sessionsCount).toFixed(1)
        )
      : null;

  const prevWeekAvgEnergy =
    prevWeekEntries.length > 0
      ? Number(
          (
            prevWeekEntries.reduce((sum, item) => sum + item.energy, 0) /
            prevWeekEntries.length
          ).toFixed(1)
        )
      : null;

  const weeklyGoal = goals.weeklyMinutes;
  const remainingMinutes = Math.max(0, weeklyGoal - totalMinutes);
  const rawPercent = weeklyGoal > 0 ? Math.round((totalMinutes / weeklyGoal) * 100) : 0;
  const progressPercent = Math.min(100, rawPercent);

  const restSet = new Set(profile.restDays);
  const last7Dates = getLastNDaysISO(7, todayISO);
  const dailyBreakdown: DailyBreakdownItem[] = last7Dates.map((date) => {
    const dayEntries = weekEntries.filter((item) => item.date === date);
    const parsed = parseLocalISO(date);
    const weekdayIdx = parsed ? parsed.getDay() : -1;
    return {
      date,
      weekday: formatShortWeekday(date),
      shortDate: formatMonthDay(date),
      minutes: dayEntries.reduce((sum, item) => sum + item.minutes, 0),
      calories: dayEntries.reduce(
        (sum, item) =>
          sum + estimateCalories(item.activity, item.minutes, item.intensity ?? 'Moderate', profile.weightKg),
        0
      ),
      sessions: dayEntries.length,
      isToday: date === todayISO,
      isPlannedRestDay: restSet.has(weekdayIdx),
    };
  });

  return {
    totalMinutes,
    totalCalories,
    prevWeekMinutes,
    minutesDelta,
    activeDays,
    prevWeekActiveDays,
    activeDaysDelta,
    sessionsCount,
    avgEnergy,
    prevWeekAvgEnergy,
    remainingMinutes,
    progressPercent,
    rawPercent,
    goalMet: totalMinutes >= weeklyGoal,
    daysGoalMet: activeDays >= goals.weeklyDays,
    dailyBreakdown,
    minutesByActivity7d: aggregateByActivity(weekEntries, profile.weightKg),
    minutesByActivityAll: aggregateByActivity(entries, profile.weightKg),
    intensityMix7d: computeIntensityMix(weekEntries),
  };
}

export function computeHeatmapWeeks(
  entries: ActivityEntry[],
  weeks: number = 12,
  todayISO: string = getTodayISO()
): HeatmapDay[][] {
  const totalDays = weeks * 7;
  const allDates = getLastNDaysISO(totalDays, todayISO);

  const byDate = new Map<string, ActivityEntry[]>();
  for (const entry of entries) {
    const list = byDate.get(entry.date) ?? [];
    list.push(entry);
    byDate.set(entry.date, list);
  }

  const flatDays: HeatmapDay[] = allDates.map((date) => {
    const dayEntries = byDate.get(date) ?? [];
    const minutes = dayEntries.reduce((sum, item) => sum + item.minutes, 0);
    const tier: 0 | 1 | 2 | 3 =
      minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : 3;

    return {
      date,
      shortDate: formatMonthDay(date),
      weekday: formatShortWeekday(date),
      minutes,
      sessions: dayEntries.length,
      tier,
      isToday: date === todayISO,
      activities: Array.from(new Set(dayEntries.map((e) => e.activity))),
    };
  });

  const columns: HeatmapDay[][] = [];
  for (let i = 0; i < flatDays.length; i += 7) {
    columns.push(flatDays.slice(i, i + 7));
  }
  return columns;
}

export function computeStreaks(
  entries: ActivityEntry[],
  todayISO: string = getTodayISO()
): StreakStats {
  const validDates = Array.from(
    new Set(entries.filter((e) => e.minutes > 0 && e.date <= todayISO).map((e) => e.date))
  ).sort((a, b) => (a < b ? 1 : -1));

  if (validDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      daysSinceLastActivity: null,
      lastActivityDate: null,
    };
  }

  const lastActivityDate = validDates[0];
  const daysSinceLastActivity = diffDaysISO(todayISO, lastActivityDate);

  let currentStreak = 0;
  if (daysSinceLastActivity <= 1) {
    currentStreak = 1;
    for (let i = 1; i < validDates.length; i++) {
      if (diffDaysISO(validDates[i - 1], validDates[i]) === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  const ascDates = [...validDates].reverse();
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < ascDates.length; i++) {
    if (diffDaysISO(ascDates[i], ascDates[i - 1]) === 1) {
      running++;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  return {
    currentStreak,
    longestStreak,
    daysSinceLastActivity,
    lastActivityDate,
  };
}

export function computePersonalRecords(
  entries: ActivityEntry[],
  profile: BodyProfile
): PersonalRecords {
  if (entries.length === 0) {
    return {
      longestSession: null,
      highestEnergyDayMinutes: 0,
      bestWeekMinutes: 0,
      totalAllTimeMinutes: 0,
      totalAllTimeCalories: 0,
    };
  }

  let longestSession = entries[0];
  let totalAllTimeMinutes = 0;
  let totalAllTimeCalories = 0;
  const dailyTotals = new Map<string, number>();

  for (const entry of entries) {
    if (entry.minutes > longestSession.minutes) longestSession = entry;
    totalAllTimeMinutes += entry.minutes;
    totalAllTimeCalories += estimateCalories(
      entry.activity,
      entry.minutes,
      entry.intensity ?? 'Moderate',
      profile.weightKg
    );
    dailyTotals.set(entry.date, (dailyTotals.get(entry.date) ?? 0) + entry.minutes);
  }

  const highestEnergyDayMinutes = Math.max(...Array.from(dailyTotals.values()), 0);

  // Best rolling 7-day window across logged dates
  const dates = Array.from(dailyTotals.keys()).sort();
  let bestWeekMinutes = 0;
  for (const endDate of dates) {
    const startDate = addDaysISO(endDate, -6);
    let sum = 0;
    for (const [d, mins] of dailyTotals.entries()) {
      if (d >= startDate && d <= endDate) sum += mins;
    }
    if (sum > bestWeekMinutes) bestWeekMinutes = sum;
  }

  return {
    longestSession,
    highestEnergyDayMinutes,
    bestWeekMinutes,
    totalAllTimeMinutes,
    totalAllTimeCalories,
  };
}

export function computeWeeklyChallenges(
  entries: ActivityEntry[],
  stats: WeeklyStats,
  todayWellness: DailyWellnessLog,
  goals: UserGoals,
  todayISO: string = getTodayISO()
): ChallengeItem[] {
  const weekStartISO = addDaysISO(todayISO, -6);
  const weekEntries = entries.filter((e) => e.date >= weekStartISO && e.date <= todayISO);
  const vigorousMinutes = weekEntries
    .filter((e) => (e.intensity ?? 'Moderate') === 'Vigorous')
    .reduce((s, e) => s + e.minutes, 0);

  return [
    {
      id: 'chg-5days',
      title: '5-Day Study Break Streak',
      description: 'Move on at least 5 separate days in the last 7 days',
      current: Math.min(5, stats.activeDays),
      target: 5,
      unit: 'days',
      completed: stats.activeDays >= 5,
    },
    {
      id: 'chg-vigorous',
      title: '60-Min High-Energy Push',
      description: 'Log 60 minutes of vigorous sports, running, or workouts this week',
      current: Math.min(60, vigorousMinutes),
      target: 60,
      unit: 'min',
      completed: vigorousMinutes >= 60,
    },
    {
      id: 'chg-water',
      title: 'Daily Hydration Target',
      description: `Drink ${goals.dailyWaterMl.toLocaleString()} ml of water today`,
      current: Math.min(goals.dailyWaterMl, todayWellness.waterMl),
      target: goals.dailyWaterMl,
      unit: 'ml',
      completed: todayWellness.waterMl >= goals.dailyWaterMl,
    },
  ];
}

export function generateSmartAlerts(
  entries: ActivityEntry[],
  stats: WeeklyStats,
  streaks: StreakStats,
  goals: UserGoals,
  profile: BodyProfile,
  todayISO: string = getTodayISO()
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const todayParsed = parseLocalISO(todayISO);
  const isPlannedRestToday = todayParsed ? profile.restDays.includes(todayParsed.getDay()) : false;

  if (entries.length === 0 || streaks.daysSinceLastActivity === null) {
    alerts.push({
      id: 'inactivity-empty',
      severity: 'warning',
      title: 'Start Moving Today',
      message: 'No activities logged yet. Record your first movement session to kick off a streak!',
      detail: 'Even a 15-minute walk between study blocks counts.',
    });
  } else if (streaks.daysSinceLastActivity >= 3) {
    const gap = streaks.daysSinceLastActivity;
    alerts.push({
      id: 'inactivity-gap',
      severity: 'warning',
      title: 'Movement Reminder',
      message: `No activity logged for ${gap} days. Time to move!`,
      detail: `Last session was on ${formatMonthDay(streaks.lastActivityDate!)}. A quick 20-minute walk or stretch breaks up long study hours.`,
    });
  } else if (streaks.daysSinceLastActivity >= 1) {
    alerts.push({
      id: 'inactivity-nudge',
      severity: 'info',
      title: isPlannedRestToday ? 'Planned Rest Day' : 'Daily Check-In',
      message: isPlannedRestToday
        ? 'Today is your scheduled recovery day—light stretching or walking is optional.'
        : streaks.daysSinceLastActivity === 1
          ? 'No activity logged today yet — add a quick session to keep your streak alive.'
          : 'No activity logged for 2 days. Log a short session today to stay on track!',
      detail:
        streaks.currentStreak > 0
          ? `Current active streak: ${streaks.currentStreak} day${streaks.currentStreak === 1 ? '' : 's'}.`
          : undefined,
    });
  } else {
    alerts.push({
      id: 'inactivity-active',
      severity: 'success',
      title: 'Active Today',
      message:
        streaks.currentStreak > 1
          ? `You moved today! ${streaks.currentStreak}-day consecutive movement streak.`
          : 'Great job moving today! Keep the momentum going tomorrow.',
      detail: `Active on ${stats.activeDays} of ${goals.weeklyDays} target days this week.`,
    });
  }

  if (stats.remainingMinutes > 0) {
    const suggestedSession = Math.min(30, stats.remainingMinutes);
    alerts.push({
      id: 'goal-remaining',
      severity: stats.progressPercent >= 50 ? 'info' : 'warning',
      title: 'Weekly Goal Gap',
      message: `You’re ${stats.remainingMinutes} minutes short of this week’s goal.`,
      detail: `${stats.totalMinutes} of ${goals.weeklyMinutes} active minutes logged (${stats.totalCalories} kcal burned). Try a ${suggestedSession}-min session today.`,
    });
  } else {
    const surplus = stats.totalMinutes - goals.weeklyMinutes;
    alerts.push({
      id: 'goal-complete',
      severity: 'success',
      title: 'Weekly Target Achieved',
      message:
        surplus > 0
          ? `Weekly goal reached! You logged ${stats.totalMinutes} minutes (${surplus} min above your ${goals.weeklyMinutes}-min target).`
          : `Weekly goal reached! You hit your ${goals.weeklyMinutes}-minute target for the last 7 days.`,
      detail: `Estimated ${stats.totalCalories} kcal burned over the last 7 days.`,
    });
  }

  if (stats.minutesByActivityAll.length > 0 && stats.avgEnergy !== null) {
    const bestEnergyActivity = [...stats.minutesByActivityAll].sort(
      (a, b) => b.avgEnergy - a.avgEnergy
    )[0];
    alerts.push({
      id: 'energy-pattern',
      severity: 'info',
      title: 'Energy & Focus Insight',
      message: `${bestEnergyActivity.activity} gives your highest post-activity energy (${bestEnergyActivity.avgEnergy}/5 avg).`,
      detail:
        stats.minutesDelta !== 0
          ? `Volume is ${stats.minutesDelta > 0 ? `+${stats.minutesDelta}` : stats.minutesDelta} min vs. the previous 7 days.`
          : 'Consistent volume compared to the previous 7 days.',
    });
  }

  return alerts;
}

export function filterEntries(
  entries: ActivityEntry[],
  filters: FilterState,
  todayISO: string = getTodayISO()
): ActivityEntry[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = entries.filter((entry) => {
    if (filters.activity !== 'All' && entry.activity !== filters.activity) {
      return false;
    }

    if (filters.datePreset === '7d') {
      const start = addDaysISO(todayISO, -6);
      if (entry.date < start || entry.date > todayISO) return false;
    } else if (filters.datePreset === '30d') {
      const start = addDaysISO(todayISO, -29);
      if (entry.date < start || entry.date > todayISO) return false;
    } else if (filters.datePreset === 'custom') {
      if (filters.startDate && entry.date < filters.startDate) return false;
      if (filters.endDate && entry.date > filters.endDate) return false;
    }

    if (query) {
      const haystack = `${entry.activity} ${entry.date} ${entry.intensity ?? ''} ${entry.note ?? ''}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  if (filters.sortBy === 'oldest') {
    return [...filtered].sort((a, b) => {
      if (a.date !== b.date) return a.date > b.date ? 1 : -1;
      return a.createdAt - b.createdAt;
    });
  }
  if (filters.sortBy === 'duration_desc') {
    return [...filtered].sort((a, b) => b.minutes - a.minutes || (a.date < b.date ? 1 : -1));
  }
  if (filters.sortBy === 'energy_desc') {
    return [...filtered].sort((a, b) => b.energy - a.energy || (a.date < b.date ? 1 : -1));
  }

  return sortEntriesNewestFirst(filtered);
}

export function computeMilestones(
  entries: ActivityEntry[],
  stats: WeeklyStats,
  streaks: StreakStats,
  weeklyGoal: number
): MilestoneItem[] {
  const totalSessions = entries.length;
  const distinctTypes = new Set(entries.map((e) => e.activity)).size;
  const totalAllTimeMins = entries.reduce((sum, e) => sum + e.minutes, 0);
  const highEnergyCount = entries.filter((e) => e.energy === 5).length;

  return [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Log your first physical activity session',
      unlocked: totalSessions >= 1,
      current: Math.min(1, totalSessions),
      target: 1,
      unit: 'session',
    },
    {
      id: 'three-day-streak',
      title: '3-Day Mover',
      description: 'Stay active for 3 consecutive days',
      unlocked: streaks.longestStreak >= 3,
      current: Math.min(3, streaks.longestStreak),
      target: 3,
      unit: 'days',
    },
    {
      id: 'weekly-goal',
      title: 'Goal Crusher',
      description: `Reach your ${weeklyGoal}-minute 7-day target`,
      unlocked: stats.goalMet,
      current: Math.min(weeklyGoal, stats.totalMinutes),
      target: weeklyGoal,
      unit: 'min',
    },
    {
      id: 'variety-mover',
      title: 'All-Rounder',
      description: 'Try at least 4 different activity categories',
      unlocked: distinctTypes >= 4,
      current: Math.min(4, distinctTypes),
      target: 4,
      unit: 'types',
    },
    {
      id: 'five-hundred-mins',
      title: '500-Minute Club',
      description: 'Accumulate 500 total active minutes',
      unlocked: totalAllTimeMins >= 500,
      current: Math.min(500, totalAllTimeMins),
      target: 500,
      unit: 'min',
    },
    {
      id: 'energizer',
      title: 'Peak Energy',
      description: 'Finish 3 sessions feeling 5/5 Energized',
      unlocked: highEnergyCount >= 3,
      current: Math.min(3, highEnergyCount),
      target: 3,
      unit: 'sessions',
    },
  ];
}
