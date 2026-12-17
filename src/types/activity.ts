export type ActivityType =
  | 'Walking'
  | 'Cycling'
  | 'Running'
  | 'Sports'
  | 'Workout'
  | 'Yoga'
  | 'Swimming'
  | 'Dance';

export type EnergyRating = 1 | 2 | 3 | 4 | 5;
export type IntensityLevel = 'Light' | 'Moderate' | 'Vigorous';

export interface ActivityEntry {
  id: string;
  date: string; // YYYY-MM-DD local calendar date
  activity: ActivityType;
  minutes: number;
  energy: EnergyRating;
  intensity?: IntensityLevel;
  note?: string;
  createdAt: number;
}

export interface ActivityFormValues {
  date: string;
  activity: ActivityType;
  minutes: string;
  energy: EnergyRating;
  intensity: IntensityLevel;
  note: string;
}

export type DateFilterPreset = 'all' | '7d' | '30d' | 'custom';
export type HistorySortBy = 'newest' | 'oldest' | 'duration_desc' | 'energy_desc';

export interface FilterState {
  search: string;
  activity: ActivityType | 'All';
  datePreset: DateFilterPreset;
  startDate: string;
  endDate: string;
  sortBy: HistorySortBy;
}

export interface UserGoals {
  weeklyMinutes: number;
  weeklyDays: number;
  dailyWaterMl: number;
  dailySteps: number;
}

export interface BodyProfile {
  weightKg: number;
  heightCm: number;
  restDays: number[]; // 0 = Sun ... 6 = Sat
}

export interface DailyWellnessLog {
  date: string;
  waterMl: number;
  steps: number;
  sleepHours: number;
  focusRating: EnergyRating;
  completedStretches: string[];
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  activity: ActivityType;
  minutes: number;
  intensity: IntensityLevel;
  stepsText: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
  isGuest?: boolean;
}

export interface UserSession {
  userId: string;
  name: string;
  email: string;
  isGuest?: boolean;
}

export interface ActivityMeta {
  type: ActivityType;
  label: string;
  color: string;
  met: number; // Base MET value for calorie estimation
}

export const ACTIVITY_OPTIONS: ActivityMeta[] = [
  { type: 'Walking', label: 'Walking', color: '#10B981', met: 3.5 },
  { type: 'Cycling', label: 'Cycling', color: '#0EA5E9', met: 6.8 },
  { type: 'Running', label: 'Running', color: '#F97316', met: 8.8 },
  { type: 'Sports', label: 'Sports', color: '#8B5CF6', met: 7.2 },
  { type: 'Workout', label: 'Workout', color: '#EF4444', met: 6.0 },
  { type: 'Yoga', label: 'Yoga', color: '#14B8A6', met: 3.0 },
  { type: 'Swimming', label: 'Swimming', color: '#3B82F6', met: 7.5 },
  { type: 'Dance', label: 'Dance', color: '#EC4899', met: 5.5 },
];

export const INTENSITY_OPTIONS: { level: IntensityLevel; label: string; hint: string; multiplier: number }[] = [
  { level: 'Light', label: 'Light', hint: 'Easy pace', multiplier: 0.8 },
  { level: 'Moderate', label: 'Moderate', hint: 'Steady effort', multiplier: 1.0 },
  { level: 'Vigorous', label: 'Vigorous', hint: 'High intensity', multiplier: 1.25 },
];

export const ENERGY_LABELS: Record<EnergyRating, string> = {
  1: 'Drained',
  2: 'Tired',
  3: 'Steady',
  4: 'Good',
  5: 'Energized',
};

export const STRETCH_CHECKLIST_ITEMS: { id: string; label: string; duration: string }[] = [
  { id: 'neck-roll', label: 'Neck & Shoulder Roll', duration: '2 min' },
  { id: 'hip-opener', label: 'Seated / Standing Hip Stretch', duration: '3 min' },
  { id: 'eye-rest', label: '20-20-20 Screen Eye Break', duration: '1 min' },
  { id: 'walk-break', label: 'Brisk Hallway or Stair Walk', duration: '5 min' },
];

export function getActivityColor(activity: ActivityType): string {
  return ACTIVITY_OPTIONS.find((item) => item.type === activity)?.color ?? '#10B981';
}

export function estimateCalories(
  activity: ActivityType,
  minutes: number,
  intensity: IntensityLevel = 'Moderate',
  weightKg: number = 60
): number {
  const baseMet = ACTIVITY_OPTIONS.find((a) => a.type === activity)?.met ?? 5.0;
  const mult = INTENSITY_OPTIONS.find((i) => i.level === intensity)?.multiplier ?? 1.0;
  const effectiveMet = baseMet * mult;
  // Standard MET formula: kcal = MET * weightKg * (minutes / 60)
  return Math.round(effectiveMet * weightKg * (minutes / 60));
}
