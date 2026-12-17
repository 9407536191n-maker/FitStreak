import { ACTIVITY_OPTIONS, ActivityFormValues, ActivityType } from '../types/activity';
import { getTodayISO, isValidCalendarDate } from './dateUtils';

export interface EntryValidationErrors {
  date?: string;
  activity?: string;
  minutes?: string;
  energy?: string;
  note?: string;
}

const VALID_ACTIVITIES = new Set<ActivityType>(ACTIVITY_OPTIONS.map((a) => a.type));

export function validateActivityForm(
  values: ActivityFormValues,
  todayISO: string = getTodayISO()
): EntryValidationErrors {
  const errors: EntryValidationErrors = {};

  const trimmedDate = values.date.trim();
  if (!trimmedDate) {
    errors.date = 'Please select an activity date.';
  } else if (!isValidCalendarDate(trimmedDate)) {
    errors.date = 'Please enter a valid calendar date.';
  } else if (trimmedDate < '2000-01-01') {
    errors.date = 'Date cannot be earlier than the year 2000.';
  } else if (trimmedDate > todayISO) {
    errors.date = 'Future dates cannot be logged. Choose today or an earlier date.';
  }

  if (!values.activity || !VALID_ACTIVITIES.has(values.activity)) {
    errors.activity = 'Please choose an activity type.';
  }

  const trimmedMinutes = values.minutes.trim();
  if (!trimmedMinutes) {
    errors.minutes = 'Please enter the number of active minutes.';
  } else {
    const parsedMinutes = Number(trimmedMinutes);
    if (!Number.isFinite(parsedMinutes) || Number.isNaN(parsedMinutes)) {
      errors.minutes = 'Minutes must be a valid number.';
    } else if (parsedMinutes <= 0) {
      errors.minutes = 'Minutes must be greater than 0.';
    } else if (parsedMinutes > 1440) {
      errors.minutes = 'Active minutes for a single session cannot exceed 1,440 (24 hours).';
    }
  }

  if (!Number.isInteger(values.energy) || values.energy < 1 || values.energy > 5) {
    errors.energy = 'Please select an energy rating from 1 to 5.';
  }

  if (values.note.trim().length > 140) {
    errors.note = 'Notes must be 140 characters or fewer.';
  }

  return errors;
}

export function validateWeeklyGoal(
  rawMinutes: string,
  rawDays?: string
): { valid: boolean; minutes?: number; days?: number; error?: string } {
  const trimmed = rawMinutes.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a weekly active-minutes target.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return { valid: false, error: 'Goal must be a whole number of minutes.' };
  }
  if (num < 15) {
    return { valid: false, error: 'Set a goal of at least 15 minutes per week.' };
  }
  if (num > 10080) {
    return { valid: false, error: 'Weekly goal cannot exceed 10,080 minutes (7 days).' };
  }

  let parsedDays = 5;
  if (rawDays !== undefined) {
    const dNum = Number(rawDays.trim());
    if (!Number.isInteger(dNum) || dNum < 1 || dNum > 7) {
      return { valid: false, error: 'Target active days must be between 1 and 7.' };
    }
    parsedDays = dNum;
  }

  return { valid: true, minutes: num, days: parsedDays };
}
