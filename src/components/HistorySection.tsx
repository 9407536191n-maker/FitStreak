import { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileUp,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACTIVITY_OPTIONS,
  ActivityEntry,
  ActivityType,
  BodyProfile,
  DateFilterPreset,
  ENERGY_LABELS,
  estimateCalories,
  FilterState,
  getActivityColor,
  HistorySortBy,
  UserGoals,
} from '../types/activity';
import { filterEntries } from '../utils/analytics';
import { formatDisplayDate, getTodayISO } from '../utils/dateUtils';
import { parseImportedBackup } from '../utils/storage';

interface HistorySectionProps {
  entries: ActivityEntry[];
  goals: UserGoals;
  profile: BodyProfile;
  onEdit: (entry: ActivityEntry) => void;
  onDelete: (id: string) => void;
  onOpenAddModal: () => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onRestoreBackup: (entries: ActivityEntry[], goals?: UserGoals) => void;
  compactLimit?: number;
  onViewAllHistory?: () => void;
}

const INITIAL_FILTERS: FilterState = {
  search: '',
  activity: 'All',
  datePreset: 'all',
  startDate: '',
  endDate: '',
  sortBy: 'newest',
};

export function HistorySection({
  entries,
  goals,
  profile,
  onEdit,
  onDelete,
  onOpenAddModal,
  onResetSampleData,
  onClearAllData,
  onRestoreBackup,
  compactLimit,
  onViewAllHistory,
}: HistorySectionProps) {
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const todayISO = getTodayISO();

  const filteredEntries = useMemo(
    () => filterEntries(entries, filters, todayISO),
    [entries, filters, todayISO]
  );

  const displayedEntries =
    compactLimit &&
    !filters.search &&
    filters.activity === 'All' &&
    filters.datePreset === 'all' &&
    filters.sortBy === 'newest'
      ? filteredEntries.slice(0, compactLimit)
      : filteredEntries;

  const filteredSummary = useMemo(() => {
    const count = filteredEntries.length;
    if (count === 0) return null;
    const totalMinutes = filteredEntries.reduce((s, item) => s + item.minutes, 0);
    const totalCalories = filteredEntries.reduce(
      (s, item) =>
        s + estimateCalories(item.activity, item.minutes, item.intensity ?? 'Moderate', profile.weightKg),
      0
    );
    const avgMinutes = Math.round(totalMinutes / count);
    return { count, totalMinutes, totalCalories, avgMinutes };
  }, [filteredEntries, profile.weightKg]);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.activity !== 'All' ||
    filters.datePreset !== 'all' ||
    filters.sortBy !== 'newest';

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
  }

  function handleExportCSV() {
    if (filteredEntries.length === 0) return;
    const headers = ['Date', 'Activity', 'Minutes', 'Intensity', 'Calories (kcal)', 'Energy (1-5)', 'Note'];
    const rows = filteredEntries.map((item) => [
      item.date,
      item.activity,
      String(item.minutes),
      item.intensity ?? 'Moderate',
      String(estimateCalories(item.activity, item.minutes, item.intensity ?? 'Moderate', profile.weightKg)),
      String(item.energy),
      `"${(item.note ?? '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fitstreak-history-${todayISO}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleExportJSON() {
    const payload = {
      app: 'FitStreak',
      exportedAt: new Date().toISOString(),
      goals,
      entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fitstreak-backup-${todayISO}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedBackup(text);
      if (!result.valid || !result.entries) {
        setImportError(result.error ?? 'Could not import backup file.');
        return;
      }
      setImportError(null);
      onRestoreBackup(result.entries, result.goals);
    };
    reader.readAsText(file);
  }

  return (
    <section className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden">
      {/* Header & Utility Actions */}
      <div className="p-5 sm:p-6 border-b border-zinc-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Activity History
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
            Showing {displayedEntries.length} of {entries.length} saved record{entries.length === 1 ? '' : 's'}
            {filteredSummary &&
              ` · ${filteredSummary.totalMinutes} min · ${filteredSummary.totalCalories.toLocaleString()} kcal · ${filteredSummary.avgMinutes} min avg`}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {entries.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportJSON}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Backup JSON</span>
              </button>
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore JSON</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetSampleData();
              setConfirmClearAll(false);
              setImportError(null);
            }}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sample Data</span>
          </button>

          {entries.length > 0 &&
            (!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-400 hover:text-rose-300 hover:border-rose-500/40 hover:bg-rose-950/30 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Clear All</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setConfirmClearAll(false);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            ))}
        </div>
      </div>

      {importError && (
        <div
          role="alert"
          className="px-5 py-3 bg-rose-950/40 border-b border-rose-500/30 text-xs font-medium text-rose-300 flex items-center justify-between gap-2"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="underline font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter, Search & Sort Bar */}
      <div className="px-5 py-4 bg-black/60 border-b border-zinc-800 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search
              className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="history-search" className="sr-only">
              Search activity history
            </label>
            <input
              id="history-search"
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search activity, intensity, or notes..."
              className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-lg border border-zinc-800 bg-zinc-950 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-zinc-500 hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="history-category-filter" className="sr-only">
              Filter by activity category
            </label>
            <select
              id="history-category-filter"
              value={filters.activity}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  activity: e.target.value as ActivityType | 'All',
                }))
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-950 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="All">All Activities</option>
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.type} value={opt.type}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="history-sort-by" className="sr-only">
              Sort entries
            </label>
            <select
              id="history-sort-by"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sortBy: e.target.value as HistorySortBy,
                }))
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-950 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="duration_desc">Longest Duration</option>
              <option value="energy_desc">Highest Energy</option>
            </select>
          </div>

          <div className="md:col-span-4 flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
                { id: 'custom', label: 'Custom' },
              ] as { id: DateFilterPreset; label: string }[]
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, datePreset: preset.id }))
                }
                className={`flex-1 min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filters.datePreset === preset.id
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {filters.datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex items-center gap-2">
              <label htmlFor="filter-start-date" className="text-xs font-medium text-zinc-400 w-10 shrink-0">
                From
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-950 text-xs text-white tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="filter-end-date" className="text-xs font-medium text-zinc-400 w-10 shrink-0">
                To
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-950 text-xs text-white tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <div className="flex items-center justify-between text-xs text-zinc-400 pt-0.5">
            <span className="tabular-nums">
              {filteredEntries.length} matching record{filteredEntries.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-semibold text-white">No activities recorded yet</p>
          <p className="mt-1 text-xs text-zinc-400 max-w-sm mx-auto">
            Start tracking your daily walks, cycling, sports, or study-break stretches to see your progress.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-4 inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Log First Entry</span>
          </button>
        </div>
      ) : displayedEntries.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-semibold text-white">No matching records</p>
          <p className="mt-1 text-xs text-zinc-400">
            Try clearing your search or widening the selected date range.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-xs font-medium text-zinc-400 bg-zinc-950">
                  <th className="py-3 pl-6 pr-4">Date</th>
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4 text-right">Duration &amp; Burn</th>
                  <th className="py-3 px-4">Intensity &amp; Energy</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80 text-sm">
                {displayedEntries.map((entry) => {
                  const isConfirming = confirmDeleteId === entry.id;
                  const kcal = estimateCalories(
                    entry.activity,
                    entry.minutes,
                    entry.intensity ?? 'Moderate',
                    profile.weightKg
                  );
                  return (
                    <tr key={entry.id} className="hover:bg-zinc-900/60 transition-colors">
                      <td className="py-3.5 pl-6 pr-4 whitespace-nowrap">
                        <span className="font-medium text-white">
                          {formatDisplayDate(entry.date, todayISO)}
                        </span>
                        <span className="block text-xs text-zinc-500 font-mono tabular-nums">
                          {entry.date}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 font-medium text-zinc-100">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: getActivityColor(entry.activity) }}
                            aria-hidden="true"
                          />
                          <span>{entry.activity}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                        <span className="font-mono font-semibold text-white">
                          {entry.minutes} min
                        </span>
                        <span className="block text-xs text-zinc-500 font-mono">
                          ~{kcal} kcal
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-zinc-300 tabular-nums">
                        <span className="text-xs font-medium text-zinc-300">
                          {entry.intensity ?? 'Moderate'}
                        </span>
                        <span className="text-zinc-600 mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-white">{entry.energy}/5</span>
                        <span className="text-xs text-zinc-500 ml-1">{ENERGY_LABELS[entry.energy]}</span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="text-xs text-zinc-400 line-clamp-1">
                          {entry.note ? entry.note : '—'}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(entry.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-md bg-rose-600 text-white text-xs font-medium hover:bg-rose-500 transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 rounded-md border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(entry)}
                              aria-label={`Edit ${entry.activity} on ${entry.date}`}
                              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              aria-label={`Delete ${entry.activity} on ${entry.date}`}
                              className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Tap List View */}
          <div className="md:hidden divide-y divide-zinc-800/80">
            {displayedEntries.map((entry) => {
              const isConfirming = confirmDeleteId === entry.id;
              const kcal = estimateCalories(
                entry.activity,
                entry.minutes,
                entry.intensity ?? 'Moderate',
                profile.weightKg
              );
              return (
                <div key={entry.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: getActivityColor(entry.activity) }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-sm text-white truncate">
                          {entry.activity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                        {formatDisplayDate(entry.date, todayISO)} ({entry.date})
                        <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
                        {entry.intensity ?? 'Moderate'}
                        <span className="mx-1.5 text-zinc-600" aria-hidden="true">·</span>
                        Energy {entry.energy}/5 ({ENERGY_LABELS[entry.energy]})
                      </p>
                      {entry.note && (
                        <p className="mt-1 text-xs text-zinc-300">{entry.note}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="font-mono text-sm font-bold text-white">
                        {entry.minutes} min
                      </span>
                      <span className="block text-[11px] font-mono text-zinc-500">
                        ~{kcal} kcal
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(entry.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-500"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-300"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(entry)}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(entry.id)}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-rose-400 hover:bg-rose-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {compactLimit &&
            onViewAllHistory &&
            filteredEntries.length > displayedEntries.length && (
              <div className="px-5 py-3.5 border-t border-zinc-800 bg-black/40 text-center">
                <button
                  type="button"
                  onClick={onViewAllHistory}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
                >
                  View all {filteredEntries.length} records in History
                </button>
              </div>
            )}
        </>
      )}
    </section>
  );
}
