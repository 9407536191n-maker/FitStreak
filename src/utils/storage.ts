import {
  ACTIVITY_OPTIONS,
  ActivityEntry,
  ActivityType,
  EnergyRating,
  IntensityLevel,
  UserGoals,
} from '../types/activity';
import { addDaysISO, getTodayISO, isValidCalendarDate } from './dateUtils';

const STORAGE_ENTRIES_KEY = 'fitstreak_entries_v1';
const STORAGE_GOAL_KEY = 'fitstreak_weekly_goal_v1';
const STORAGE_DAYS_GOAL_KEY = 'fitstreak_weekly_days_goal_v1';
const STORAGE_INITIALIZED_KEY = 'fitstreak_initialized_v1';

export const DEFAULT_WEEKLY_GOAL = 300;
export const DEFAULT_WEEKLY_DAYS_GOAL = 5;

const VALID_TYPES = new Set<ActivityType>(ACTIVITY_OPTIONS.map((a) => a.type));
const VALID_INTENSITIES = new Set<IntensityLevel>(['Light', 'Moderate', 'Vigorous']);

export function createSampleEntries(todayISO: string = getTodayISO()): ActivityEntry[] {
  const now = Date.now();
  return [
    {
      id: 'sample-1',
      date: addDaysISO(todayISO, -3),
      activity: 'Yoga',
      minutes: 40,
      energy: 4,
      intensity: 'Light',
      note: 'Evening stretch after study session',
      createdAt: now - 3 * 86_400_000,
    },
    {
      id: 'sample-2',
      date: addDaysISO(todayISO, -4),
      activity: 'Sports',
      minutes: 50,
      energy: 5,
      intensity: 'Vigorous',
      note: 'After-school badminton doubles',
      createdAt: now - 4 * 86_400_000,
    },
    {
      id: 'sample-3',
      date: addDaysISO(todayISO, -5),
      activity: 'Cycling',
      minutes: 45,
      energy: 4,
      intensity: 'Moderate',
      note: 'Neighborhood cycling loop',
      createdAt: now - 5 * 86_400_000,
    },
    {
      id: 'sample-4',
      date: addDaysISO(todayISO, -6),
      activity: 'Walking',
      minutes: 45,
      energy: 3,
      intensity: 'Light',
      note: 'Walked home from school',
      createdAt: now - 6 * 86_400_000,
    },
    {
      id: 'sample-5',
      date: addDaysISO(todayISO, -9),
      activity: 'Running',
      minutes: 35,
      energy: 4,
      intensity: 'Vigorous',
      note: 'Morning park jog',
      createdAt: now - 9 * 86_400_000,
    },
    {
      id: 'sample-6',
      date: addDaysISO(todayISO, -11),
      activity: 'Workout',
      minutes: 40,
      energy: 5,
      intensity: 'Vigorous',
      note: 'Bodyweight core & squats',
      createdAt: now - 11 * 86_400_000,
    },
    {
      id: 'sample-7',
      date: addDaysISO(todayISO, -13),
      activity: 'Cycling',
      minutes: 35,
      energy: 4,
      intensity: 'Moderate',
      note: 'Weekend park ride',
      createdAt: now - 13 * 86_400_000,
    },
    {
      id: 'sample-8',
      date: addDaysISO(todayISO, -18),
      activity: 'Swimming',
      minutes: 45,
      energy: 5,
      intensity: 'Moderate',
      note: 'Pool laps after exams',
      createdAt: now - 18 * 86_400_000,
    },
    {
      id: 'sample-9',
      date: addDaysISO(todayISO, -24),
      activity: 'Dance',
      minutes: 30,
      energy: 5,
      intensity: 'Moderate',
      note: 'Evening cardio dance session',
      createdAt: now - 24 * 86_400_000,
    },
  ];
}

export function sanitizeEntry(raw: unknown): ActivityEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'string' || !obj.id) return null;
  if (typeof obj.date !== 'string' || !isValidCalendarDate(obj.date)) return null;
  if (typeof obj.activity !== 'string' || !VALID_TYPES.has(obj.activity as ActivityType)) return null;

  const minutes = Number(obj.minutes);
  if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 1440) return null;

  const energyNum = Number(obj.energy);
  if (!Number.isInteger(energyNum) || energyNum < 1 || energyNum > 5) return null;

  const intensity =
    typeof obj.intensity === 'string' && VALID_INTENSITIES.has(obj.intensity as IntensityLevel)
      ? (obj.intensity as IntensityLevel)
      : 'Moderate';

  return {
    id: obj.id,
    date: obj.date,
    activity: obj.activity as ActivityType,
    minutes: Math.round(minutes),
    energy: energyNum as EnergyRating,
    intensity,
    note: typeof obj.note === 'string' ? obj.note.slice(0, 140) : undefined,
    createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
  };
}

export function loadStoredEntries(): ActivityEntry[] {
  try {
    const initialized = localStorage.getItem(STORAGE_INITIALIZED_KEY);
    const rawEntries = localStorage.getItem(STORAGE_ENTRIES_KEY);

    if (!initialized && rawEntries === null) {
      const seeded = createSampleEntries();
      localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
      localStorage.setItem(STORAGE_ENTRIES_KEY, JSON.stringify(seeded));
      return seeded;
    }

    if (!rawEntries) return [];
    const parsed = JSON.parse(rawEntries);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeEntry).filter((item): item is ActivityEntry => item !== null);
  } catch {
    return createSampleEntries();
  }
}

export function saveEntries(entries: ActivityEntry[]): void {
  try {
    localStorage.setItem(STORAGE_INITIALIZED_KEY, 'true');
    localStorage.setItem(STORAGE_ENTRIES_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredGoals(): UserGoals {
  let weeklyMinutes = DEFAULT_WEEKLY_GOAL;
  let weeklyDays = DEFAULT_WEEKLY_DAYS_GOAL;

  try {
    const rawMins = localStorage.getItem(STORAGE_GOAL_KEY);
    if (rawMins) {
      const parsed = Number(rawMins);
      if (Number.isFinite(parsed) && parsed >= 15 && parsed <= 10080) {
        weeklyMinutes = Math.round(parsed);
      }
    }

    const rawDays = localStorage.getItem(STORAGE_DAYS_GOAL_KEY);
    if (rawDays) {
      const parsedDays = Number(rawDays);
      if (Number.isInteger(parsedDays) && parsedDays >= 1 && parsedDays <= 7) {
        weeklyDays = parsedDays;
      }
    }
  } catch {
    // Ignore storage errors
  }

  return { weeklyMinutes, weeklyDays };
}

export function saveGoals(goals: UserGoals): void {
  try {
    localStorage.setItem(STORAGE_GOAL_KEY, String(goals.weeklyMinutes));
    localStorage.setItem(STORAGE_DAYS_GOAL_KEY, String(goals.weeklyDays));
  } catch {
    // Ignore storage errors
  }
}

export function parseImportedBackup(jsonText: string): {
  valid: boolean;
  entries?: ActivityEntry[];
  goals?: UserGoals;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonText);
    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).entries)
        ? ((parsed as Record<string, unknown>).entries as unknown[])
        : null;

    if (!rawList) {
      return { valid: false, error: 'Invalid backup file format. Expected FitStreak JSON.' };
    }

    const sanitized = rawList
      .map(sanitizeEntry)
      .filter((item): item is ActivityEntry => item !== null);

    if (rawList.length > 0 && sanitized.length === 0) {
      return { valid: false, error: 'No valid activity entries found in backup file.' };
    }

    let goals: UserGoals | undefined;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const rawGoals = (parsed as Record<string, unknown>).goals as Record<string, unknown> | undefined;
      if (rawGoals) {
        const mins = Number(rawGoals.weeklyMinutes);
        const days = Number(rawGoals.weeklyDays);
        if (Number.isFinite(mins) && mins >= 15 && mins <= 10080) {
          goals = {
            weeklyMinutes: Math.round(mins),
            weeklyDays: Number.isInteger(days) && days >= 1 && days <= 7 ? days : DEFAULT_WEEKLY_DAYS_GOAL,
          };
        }
      }
    }

    return { valid: true, entries: sanitized, goals };
  } catch {
    return { valid: false, error: 'Could not parse JSON file.' };
  }
}
