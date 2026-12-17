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
}

export interface ActivityMeta {
  type: ActivityType;
  label: string;
  color: string;
  tintClass: string;
}

export const ACTIVITY_OPTIONS: ActivityMeta[] = [
  { type: 'Walking', label: 'Walking', color: '#059669', tintClass: 'bg-emerald-600' },
  { type: 'Cycling', label: 'Cycling', color: '#0284C7', tintClass: 'bg-sky-600' },
  { type: 'Running', label: 'Running', color: '#EA580C', tintClass: 'bg-orange-600' },
  { type: 'Sports', label: 'Sports', color: '#7C3AED', tintClass: 'bg-violet-600' },
  { type: 'Workout', label: 'Workout', color: '#DC2626', tintClass: 'bg-red-600' },
  { type: 'Yoga', label: 'Yoga', color: '#0D9488', tintClass: 'bg-teal-600' },
  { type: 'Swimming', label: 'Swimming', color: '#2563EB', tintClass: 'bg-blue-600' },
  { type: 'Dance', label: 'Dance', color: '#DB2777', tintClass: 'bg-pink-600' },
];

export const INTENSITY_OPTIONS: { level: IntensityLevel; label: string; hint: string }[] = [
  { level: 'Light', label: 'Light', hint: 'Easy pace, casual stretch' },
  { level: 'Moderate', label: 'Moderate', hint: 'Steady breathing, brisk pace' },
  { level: 'Vigorous', label: 'Vigorous', hint: 'Fast heart rate, high effort' },
];

export const ENERGY_LABELS: Record<EnergyRating, string> = {
  1: 'Drained',
  2: 'Tired',
  3: 'Steady',
  4: 'Good',
  5: 'Energized',
};

export function getActivityColor(activity: ActivityType): string {
  return ACTIVITY_OPTIONS.find((item) => item.type === activity)?.color ?? '#059669';
}
