import {
  ACTIVITY_OPTIONS,
  ActivityEntry,
  ActivityType,
  BodyProfile,
  DailyWellnessLog,
  EnergyRating,
  IntensityLevel,
  UserGoals,
  WorkoutRoutine,
} from '../types/activity';
import { addDaysISO, getTodayISO, isValidCalendarDate } from './dateUtils';

export const DEFAULT_WEEKLY_GOAL = 300;
export const DEFAULT_WEEKLY_DAYS_GOAL = 5;
export const DEFAULT_WATER_GOAL = 2500;
export const DEFAULT_STEPS_GOAL = 8000;

export const DEFAULT_GOALS: UserGoals = {
  weeklyMinutes: DEFAULT_WEEKLY_GOAL,
  weeklyDays: DEFAULT_WEEKLY_DAYS_GOAL,
  dailyWaterMl: DEFAULT_WATER_GOAL,
  dailySteps: DEFAULT_STEPS_GOAL,
};

export const DEFAULT_BODY_PROFILE: BodyProfile = {
  weightKg: 60,
  heightCm: 170,
  restDays: [0], // Sunday default planned rest day
};

const VALID_TYPES = new Set<ActivityType>(ACTIVITY_OPTIONS.map((a) => a.type));
const VALID_INTENSITIES = new Set<IntensityLevel>(['Light', 'Moderate', 'Vigorous']);

function userKey(userId: string, suffix: string): string {
  return `fitstreak_u_${userId}_${suffix}_v1`;
}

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

export function createDefaultRoutines(): WorkoutRoutine[] {
  return [
    {
      id: 'rtn-morning-reset',
      name: 'Morning Desk Reset',
      activity: 'Yoga',
      minutes: 15,
      intensity: 'Light',
      stepsText: 'Cat-cow · Shoulder openers · Forward fold · Deep breathing',
    },
    {
      id: 'rtn-study-hiit',
      name: 'Between-Study Cardio Burst',
      activity: 'Workout',
      minutes: 20,
      intensity: 'Vigorous',
      stepsText: 'Jumping jacks · Bodyweight squats · Plank hold · High knees',
    },
    {
      id: 'rtn-evening-walk',
      name: 'Post-Tuition Sunset Walk',
      activity: 'Walking',
      minutes: 30,
      intensity: 'Moderate',
      stepsText: 'Brisk outdoor loop without phone screen',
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

export function loadStoredEntries(userId: string): ActivityEntry[] {
  try {
    const initKey = userKey(userId, 'initialized');
    const entriesKey = userKey(userId, 'entries');
    const initialized = localStorage.getItem(initKey);
    const rawEntries = localStorage.getItem(entriesKey);

    if (!initialized && rawEntries === null) {
      // Seed sample entries for Guest Demo or first-time accounts so dashboard is immediately rich
      const seeded = createSampleEntries();
      localStorage.setItem(initKey, 'true');
      localStorage.setItem(entriesKey, JSON.stringify(seeded));
      return seeded;
    }

    if (!rawEntries) return [];
    const parsed = JSON.parse(rawEntries);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeEntry).filter((item): item is ActivityEntry => item !== null);
  } catch {
    return [];
  }
}

export function saveEntries(userId: string, entries: ActivityEntry[]): void {
  try {
    localStorage.setItem(userKey(userId, 'initialized'), 'true');
    localStorage.setItem(userKey(userId, 'entries'), JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredGoals(userId: string): UserGoals {
  try {
    const raw = localStorage.getItem(userKey(userId, 'goals'));
    if (!raw) return DEFAULT_GOALS;
    const parsed = JSON.parse(raw) as Partial<UserGoals>;
    return {
      weeklyMinutes:
        typeof parsed.weeklyMinutes === 'number' && parsed.weeklyMinutes >= 15 && parsed.weeklyMinutes <= 10080
          ? Math.round(parsed.weeklyMinutes)
          : DEFAULT_WEEKLY_GOAL,
      weeklyDays:
        typeof parsed.weeklyDays === 'number' && parsed.weeklyDays >= 1 && parsed.weeklyDays <= 7
          ? Math.round(parsed.weeklyDays)
          : DEFAULT_WEEKLY_DAYS_GOAL,
      dailyWaterMl:
        typeof parsed.dailyWaterMl === 'number' && parsed.dailyWaterMl >= 500 && parsed.dailyWaterMl <= 8000
          ? Math.round(parsed.dailyWaterMl)
          : DEFAULT_WATER_GOAL,
      dailySteps:
        typeof parsed.dailySteps === 'number' && parsed.dailySteps >= 1000 && parsed.dailySteps <= 50000
          ? Math.round(parsed.dailySteps)
          : DEFAULT_STEPS_GOAL,
    };
  } catch {
    return DEFAULT_GOALS;
  }
}

export function saveGoals(userId: string, goals: UserGoals): void {
  try {
    localStorage.setItem(userKey(userId, 'goals'), JSON.stringify(goals));
  } catch {
    // Ignore storage errors
  }
}

export function loadBodyProfile(userId: string): BodyProfile {
  try {
    const raw = localStorage.getItem(userKey(userId, 'profile'));
    if (!raw) return DEFAULT_BODY_PROFILE;
    const parsed = JSON.parse(raw) as Partial<BodyProfile>;
    return {
      weightKg:
        typeof parsed.weightKg === 'number' && parsed.weightKg >= 25 && parsed.weightKg <= 250
          ? parsed.weightKg
          : DEFAULT_BODY_PROFILE.weightKg,
      heightCm:
        typeof parsed.heightCm === 'number' && parsed.heightCm >= 100 && parsed.heightCm <= 240
          ? parsed.heightCm
          : DEFAULT_BODY_PROFILE.heightCm,
      restDays: Array.isArray(parsed.restDays)
        ? parsed.restDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        : DEFAULT_BODY_PROFILE.restDays,
    };
  } catch {
    return DEFAULT_BODY_PROFILE;
  }
}

export function saveBodyProfile(userId: string, profile: BodyProfile): void {
  try {
    localStorage.setItem(userKey(userId, 'profile'), JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function loadWellnessLogs(userId: string, todayISO: string = getTodayISO()): Record<string, DailyWellnessLog> {
  try {
    const raw = localStorage.getItem(userKey(userId, 'wellness'));
    if (!raw) {
      return {
        [todayISO]: {
          date: todayISO,
          waterMl: 1250,
          steps: 4200,
          sleepHours: 7.5,
          focusRating: 4,
          completedStretches: ['eye-rest'],
        },
      };
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveWellnessLogs(userId: string, logs: Record<string, DailyWellnessLog>): void {
  try {
    localStorage.setItem(userKey(userId, 'wellness'), JSON.stringify(logs));
  } catch {
    // Ignore storage errors
  }
}

export function loadWorkoutRoutines(userId: string): WorkoutRoutine[] {
  try {
    const raw = localStorage.getItem(userKey(userId, 'routines'));
    if (!raw) return createDefaultRoutines();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : createDefaultRoutines();
  } catch {
    return createDefaultRoutines();
  }
}

export function saveWorkoutRoutines(userId: string, routines: WorkoutRoutine[]): void {
  try {
    localStorage.setItem(userKey(userId, 'routines'), JSON.stringify(routines));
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
            dailyWaterMl:
              typeof rawGoals.dailyWaterMl === 'number' ? rawGoals.dailyWaterMl : DEFAULT_WATER_GOAL,
            dailySteps:
              typeof rawGoals.dailySteps === 'number' ? rawGoals.dailySteps : DEFAULT_STEPS_GOAL,
          };
        }
      }
    }

    return { valid: true, entries: sanitized, goals };
  } catch {
    return { valid: false, error: 'Could not parse JSON file.' };
  }
}
