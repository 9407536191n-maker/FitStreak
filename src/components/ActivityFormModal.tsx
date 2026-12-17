import { useEffect, useState } from 'react';
import { X, Zap } from 'lucide-react';
import {
  ACTIVITY_OPTIONS,
  ActivityEntry,
  ActivityFormValues,
  ActivityType,
  ENERGY_LABELS,
  EnergyRating,
  INTENSITY_OPTIONS,
  IntensityLevel,
} from '../types/activity';
import { getTodayISO } from '../utils/dateUtils';
import { EntryValidationErrors, validateActivityForm } from '../utils/validation';

interface ActivityFormModalProps {
  isOpen: boolean;
  editingEntry: ActivityEntry | null;
  presetDate?: string;
  presetActivity?: ActivityType;
  presetMinutes?: number;
  presetIntensity?: IntensityLevel;
  presetNote?: string;
  onClose: () => void;
  onSave: (values: Omit<ActivityEntry, 'id' | 'createdAt'>, existingId?: string) => void;
}

const MINUTE_PRESETS = [15, 30, 45, 60];
const ENERGY_LEVELS: EnergyRating[] = [1, 2, 3, 4, 5];

const QUICK_TEMPLATES: {
  label: string;
  activity: ActivityType;
  minutes: number;
  intensity: IntensityLevel;
  energy: EnergyRating;
  note: string;
}[] = [
  {
    label: '15m Study Walk',
    activity: 'Walking',
    minutes: 15,
    intensity: 'Light',
    energy: 4,
    note: 'Brisk study-break walk',
  },
  {
    label: '20m Desk Stretch',
    activity: 'Yoga',
    minutes: 20,
    intensity: 'Light',
    energy: 4,
    note: 'Post-class mobility & stretch',
  },
  {
    label: '30m Bike Ride',
    activity: 'Cycling',
    minutes: 30,
    intensity: 'Moderate',
    energy: 4,
    note: 'Evening neighborhood ride',
  },
  {
    label: '45m Sports',
    activity: 'Sports',
    minutes: 45,
    intensity: 'Vigorous',
    energy: 5,
    note: 'After-school game with friends',
  },
];

export function ActivityFormModal({
  isOpen,
  editingEntry,
  presetDate,
  presetActivity,
  presetMinutes,
  presetIntensity,
  presetNote,
  onClose,
  onSave,
}: ActivityFormModalProps) {
  const [values, setValues] = useState<ActivityFormValues>({
    date: getTodayISO(),
    activity: 'Walking',
    minutes: '30',
    energy: 4,
    intensity: 'Moderate',
    note: '',
  });
  const [errors, setErrors] = useState<EntryValidationErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingEntry) {
      setValues({
        date: editingEntry.date,
        activity: editingEntry.activity,
        minutes: String(editingEntry.minutes),
        energy: editingEntry.energy,
        intensity: editingEntry.intensity ?? 'Moderate',
        note: editingEntry.note ?? '',
      });
    } else {
      setValues({
        date: presetDate ?? getTodayISO(),
        activity: presetActivity ?? 'Walking',
        minutes: presetMinutes ? String(presetMinutes) : '',
        energy: 4,
        intensity: presetIntensity ?? 'Moderate',
        note: presetNote ?? '',
      });
    }
    setErrors({});
  }, [isOpen, editingEntry, presetDate, presetActivity, presetMinutes, presetIntensity, presetNote]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function applyTemplate(tpl: (typeof QUICK_TEMPLATES)[number]) {
    setValues((prev) => ({
      ...prev,
      activity: tpl.activity,
      minutes: String(tpl.minutes),
      intensity: tpl.intensity,
      energy: tpl.energy,
      note: tpl.note,
    }));
    setErrors({});
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationErrors = validateActivityForm(values, getTodayISO());
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSave(
      {
        date: values.date.trim(),
        activity: values.activity,
        minutes: Math.round(Number(values.minutes.trim())),
        energy: values.energy,
        intensity: values.intensity,
        note: values.note.trim() || undefined,
      },
      editingEntry?.id
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-zinc-950 rounded-t-2xl sm:rounded-2xl border border-zinc-800 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sm:hidden w-10 h-1 bg-zinc-700 rounded-full mx-auto mt-3" aria-hidden="true" />

        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
          <div>
            <h2 id="activity-form-title" className="font-display text-lg font-bold text-white">
              {editingEntry ? 'Edit Activity' : 'Log Physical Activity'}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Saved privately to your account in this browser
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-5">
          {!editingEntry && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 mb-2">
                <Zap className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>Quick Fill Templates</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-black text-left text-xs font-medium text-zinc-300 hover:bg-emerald-950/40 hover:border-emerald-500/40 hover:text-emerald-200 transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="entry-date" className="block text-sm font-medium text-zinc-200">
              Date
            </label>
            <input
              id="entry-date"
              type="date"
              value={values.date}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, date: e.target.value }));
                if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              aria-invalid={Boolean(errors.date)}
              className={`mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-black text-sm text-white tabular-nums focus:outline-none focus:ring-2 ${
                errors.date
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/20'
              }`}
            />
            {errors.date && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.date}
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-zinc-200">Activity</span>
            <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ACTIVITY_OPTIONS.map((opt) => {
                const isSelected = values.activity === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => {
                      setValues((prev) => ({ ...prev, activity: opt.type }));
                      if (errors.activity) setErrors((prev) => ({ ...prev, activity: undefined }));
                    }}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                        : 'border-zinc-800 bg-black text-zinc-300 hover:bg-zinc-900'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: opt.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {errors.activity && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.activity}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="entry-minutes" className="block text-sm font-medium text-zinc-200">
                Active Minutes
              </label>
              <div className="flex items-center gap-1.5">
                {MINUTE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setValues((prev) => ({ ...prev, minutes: String(preset) }));
                      if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                      values.minutes === String(preset)
                        ? 'bg-emerald-600 text-white'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
              </div>
            </div>
            <input
              id="entry-minutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={1440}
              placeholder="e.g. 30"
              value={values.minutes}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, minutes: e.target.value }));
                if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
              }}
              aria-invalid={Boolean(errors.minutes)}
              className={`mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-black text-sm font-mono tabular-nums text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 ${
                errors.minutes
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-zinc-800 focus:border-emerald-500 focus:ring-emerald-500/20'
              }`}
            />
            {errors.minutes && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.minutes}
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-zinc-200">Effort Intensity</span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {INTENSITY_OPTIONS.map((opt) => {
                const isSelected = values.intensity === opt.level;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    onClick={() => setValues((prev) => ({ ...prev, intensity: opt.level }))}
                    aria-pressed={isSelected}
                    className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                        : 'border-zinc-800 bg-black text-zinc-300 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="block text-xs font-semibold">{opt.label}</span>
                    <span className="block text-[10px] text-zinc-500 truncate">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-zinc-200">
              Energy After (1 to 5)
            </span>
            <div className="mt-1.5 grid grid-cols-5 gap-2">
              {ENERGY_LEVELS.map((level) => {
                const isSelected = values.energy === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      setValues((prev) => ({ ...prev, energy: level }));
                      if (errors.energy) setErrors((prev) => ({ ...prev, energy: undefined }));
                    }}
                    aria-pressed={isSelected}
                    className={`min-h-[48px] px-1.5 py-2 rounded-lg border flex flex-col items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                        : 'border-zinc-800 bg-black text-zinc-300 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="font-mono text-sm font-semibold tabular-nums">{level}</span>
                    <span className="text-[10px] text-zinc-500 truncate max-w-full">
                      {ENERGY_LABELS[level]}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.energy && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.energy}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="entry-note" className="block text-sm font-medium text-zinc-200">
              Note <span className="text-zinc-500 font-normal">(optional)</span>
            </label>
            <input
              id="entry-note"
              type="text"
              maxLength={140}
              placeholder="e.g. Walked home after coaching class"
              value={values.note}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, note: e.target.value }));
                if (errors.note) setErrors((prev) => ({ ...prev, note: undefined }));
              }}
              className="mt-1.5 w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-zinc-800 bg-black text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            {errors.note && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.note}
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 active:scale-[0.98] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              {editingEntry ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
