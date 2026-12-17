import { useEffect, useMemo, useState } from 'react';
import { ActivityFormModal } from './components/ActivityFormModal';
import { DashboardOverview } from './components/DashboardOverview';
import { DemoVideoModal } from './components/DemoVideoModal';
import { AppView, Header } from './components/Header';
import { HistorySection } from './components/HistorySection';
import { MilestonesPanel } from './components/MilestonesPanel';
import { MobileTabBar } from './components/MobileTabBar';
import { MovementTimer } from './components/MovementTimer';
import { SmartAlerts } from './components/SmartAlerts';
import { ActivityEntry, ActivityType, UserGoals } from './types/activity';
import {
  computeHeatmapWeeks,
  computeMilestones,
  computeStreaks,
  computeWeeklyStats,
  generateSmartAlerts,
} from './utils/analytics';
import { getTodayISO } from './utils/dateUtils';
import {
  createSampleEntries,
  DEFAULT_WEEKLY_DAYS_GOAL,
  DEFAULT_WEEKLY_GOAL,
  loadStoredEntries,
  loadStoredGoals,
  saveEntries,
  saveGoals,
} from './utils/storage';

export default function App() {
  const [entries, setEntries] = useState<ActivityEntry[]>(() => loadStoredEntries());
  const [goals, setGoals] = useState<UserGoals>(() => loadStoredGoals());
  const [activeView, setActiveView] = useState<AppView>('dashboard');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDemoVideoOpen, setIsDemoVideoOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ActivityEntry | null>(null);
  const [presetDate, setPresetDate] = useState<string | undefined>(undefined);
  const [presetActivity, setPresetActivity] = useState<ActivityType | undefined>(undefined);
  const [presetMinutes, setPresetMinutes] = useState<number | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const todayISO = getTodayISO();

  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    saveGoals(goals);
  }, [goals]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const weeklyStats = useMemo(
    () => computeWeeklyStats(entries, goals, todayISO),
    [entries, goals, todayISO]
  );

  const heatmapWeeks = useMemo(
    () => computeHeatmapWeeks(entries, 12, todayISO),
    [entries, todayISO]
  );

  const streaks = useMemo(() => computeStreaks(entries, todayISO), [entries, todayISO]);

  const smartAlerts = useMemo(
    () => generateSmartAlerts(entries, weeklyStats, streaks, goals),
    [entries, weeklyStats, streaks, goals]
  );

  const milestones = useMemo(
    () => computeMilestones(entries, weeklyStats, streaks, goals.weeklyMinutes),
    [entries, weeklyStats, streaks, goals.weeklyMinutes]
  );

  function openAddModal(dateOverride?: string) {
    setEditingEntry(null);
    setPresetDate(dateOverride);
    setPresetActivity(undefined);
    setPresetMinutes(undefined);
    setIsFormOpen(true);
  }

  function openEditModal(entry: ActivityEntry) {
    setEditingEntry(entry);
    setPresetDate(undefined);
    setPresetActivity(undefined);
    setPresetMinutes(undefined);
    setIsFormOpen(true);
  }

  function openTimerLogModal(activity: ActivityType, minutes: number) {
    setEditingEntry(null);
    setPresetDate(todayISO);
    setPresetActivity(activity);
    setPresetMinutes(minutes);
    setIsFormOpen(true);
  }

  function handleSaveEntry(
    payload: Omit<ActivityEntry, 'id' | 'createdAt'>,
    existingId?: string
  ) {
    if (existingId) {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === existingId ? { ...item, ...payload } : item
        )
      );
      setToastMessage('Activity record updated.');
    } else {
      const newEntry: ActivityEntry = {
        ...payload,
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: Date.now(),
      };
      setEntries((prev) => [newEntry, ...prev]);
      setToastMessage(`Logged ${payload.minutes} min of ${payload.activity}.`);
    }
  }

  function handleDeleteEntry(id: string) {
    setEntries((prev) => prev.filter((item) => item.id !== id));
    setToastMessage('Activity record deleted.');
  }

  function handleUpdateGoals(newGoals: UserGoals) {
    setGoals(newGoals);
    setToastMessage(
      `Targets updated: ${newGoals.weeklyMinutes} min across ${newGoals.weeklyDays} days/week.`
    );
  }

  function handleResetSampleData() {
    setEntries(createSampleEntries(todayISO));
    setGoals({
      weeklyMinutes: DEFAULT_WEEKLY_GOAL,
      weeklyDays: DEFAULT_WEEKLY_DAYS_GOAL,
    });
    setToastMessage('Sample student activity data restored.');
  }

  function handleClearAllData() {
    setEntries([]);
    setToastMessage('All activity records cleared.');
  }

  function handleRestoreBackup(restoredEntries: ActivityEntry[], restoredGoals?: UserGoals) {
    setEntries(restoredEntries);
    if (restoredGoals) {
      setGoals(restoredGoals);
    }
    setToastMessage(`Restored ${restoredEntries.length} activity record(s) from backup.`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900 pb-20 md:pb-0">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenAddModal={() => openAddModal()}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {activeView === 'dashboard' && 'Daily Movement Dashboard'}
              {activeView === 'history' && 'Saved Activity History'}
              {activeView === 'timer' && 'Active Study-Break Timer'}
              {activeView === 'milestones' && 'Streaks & Milestones'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {activeView === 'dashboard' &&
                'Track your last 7 days, compare week-over-week trends, and inspect 12-week consistency.'}
              {activeView === 'history' &&
                'Search, sort, filter, edit, export CSV, or restore JSON backups saved in your browser.'}
              {activeView === 'timer' &&
                'Run a stopwatch with laps, countdown timer, or interval circuit and save directly to your log.'}
              {activeView === 'milestones' &&
                'Stay consistent day after day to unlock personal student movement milestones.'}
            </p>
          </div>
          <p className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
            Today · {todayISO}
          </p>
        </div>

        {/* Transient Feedback Toast */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 flex items-center justify-between gap-3"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeView === 'dashboard' && (
          <>
            <SmartAlerts alerts={smartAlerts} onQuickLog={() => openAddModal()} />
            <DashboardOverview
              stats={weeklyStats}
              streaks={streaks}
              heatmapWeeks={heatmapWeeks}
              goals={goals}
              onUpdateGoals={handleUpdateGoals}
              onOpenAddModal={(dateOverride) => openAddModal(dateOverride)}
            />
            <HistorySection
              entries={entries}
              goals={goals}
              onEdit={openEditModal}
              onDelete={handleDeleteEntry}
              onOpenAddModal={() => openAddModal()}
              onResetSampleData={handleResetSampleData}
              onClearAllData={handleClearAllData}
              onRestoreBackup={handleRestoreBackup}
              compactLimit={6}
              onViewAllHistory={() => setActiveView('history')}
            />
          </>
        )}

        {activeView === 'history' && (
          <HistorySection
            entries={entries}
            goals={goals}
            onEdit={openEditModal}
            onDelete={handleDeleteEntry}
            onOpenAddModal={() => openAddModal()}
            onResetSampleData={handleResetSampleData}
            onClearAllData={handleClearAllData}
            onRestoreBackup={handleRestoreBackup}
          />
        )}

        {activeView === 'timer' && (
          <MovementTimer onLogSession={openTimerLogModal} />
        )}

        {activeView === 'milestones' && (
          <MilestonesPanel streaks={streaks} milestones={milestones} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 px-4 sm:px-6 text-center text-xs text-slate-500">
        <span>FitStreak · Student Activity Tracker · Saved locally in your browser with no sign-up required</span>
        <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setIsDemoVideoOpen(true)}
          className="font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
        >
          3-Min Demo Video
        </button>
      </footer>

      <MobileTabBar activeView={activeView} onChangeView={setActiveView} />

      <ActivityFormModal
        isOpen={isFormOpen}
        editingEntry={editingEntry}
        presetDate={presetDate}
        presetActivity={presetActivity}
        presetMinutes={presetMinutes}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveEntry}
      />

      <DemoVideoModal
        isOpen={isDemoVideoOpen}
        onClose={() => setIsDemoVideoOpen(false)}
      />
    </div>
  );
}
