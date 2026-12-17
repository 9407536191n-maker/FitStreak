import { useEffect, useMemo, useState } from 'react';
import { ActivityFormModal } from './components/ActivityFormModal';
import { AuthScreen } from './components/AuthScreen';
import { DashboardOverview } from './components/DashboardOverview';
import { DemoVideoModal } from './components/DemoVideoModal';
import { AppView, Header } from './components/Header';
import { HistorySection } from './components/HistorySection';
import { MobileTabBar } from './components/MobileTabBar';
import { MovementTimer } from './components/MovementTimer';
import { ProfilePanel } from './components/ProfilePanel';
import { SmartAlerts } from './components/SmartAlerts';
import { WellnessHub } from './components/WellnessHub';
import {
  ActivityEntry,
  ActivityType,
  BodyProfile,
  DailyWellnessLog,
  IntensityLevel,
  UserGoals,
  UserSession,
  WorkoutRoutine,
} from './types/activity';
import {
  computeHeatmapWeeks,
  computeMilestones,
  computePersonalRecords,
  computeStreaks,
  computeWeeklyChallenges,
  computeWeeklyStats,
  generateSmartAlerts,
} from './utils/analytics';
import { loadActiveSession, logoutSession } from './utils/auth';
import { getTodayISO } from './utils/dateUtils';
import {
  createDefaultRoutines,
  createSampleEntries,
  DEFAULT_BODY_PROFILE,
  DEFAULT_GOALS,
  loadBodyProfile,
  loadStoredEntries,
  loadStoredGoals,
  loadWellnessLogs,
  loadWorkoutRoutines,
  saveBodyProfile,
  saveEntries,
  saveGoals,
  saveWellnessLogs,
  saveWorkoutRoutines,
} from './utils/storage';

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => loadActiveSession());

  if (!session) {
    return <AuthScreen onAuthenticated={(newSession) => setSession(newSession)} />;
  }

  return (
    <AuthenticatedWorkspace
      key={session.userId}
      session={session}
      onLogout={() => {
        logoutSession();
        setSession(null);
      }}
    />
  );
}

interface AuthenticatedWorkspaceProps {
  session: UserSession;
  onLogout: () => void;
}

function AuthenticatedWorkspace({ session, onLogout }: AuthenticatedWorkspaceProps) {
  const userId = session.userId;
  const todayISO = getTodayISO();

  const [entries, setEntries] = useState<ActivityEntry[]>(() => loadStoredEntries(userId));
  const [goals, setGoals] = useState<UserGoals>(() => loadStoredGoals(userId));
  const [profile, setProfile] = useState<BodyProfile>(() => loadBodyProfile(userId));
  const [wellnessMap, setWellnessMap] = useState<Record<string, DailyWellnessLog>>(() =>
    loadWellnessLogs(userId, todayISO)
  );
  const [routines, setRoutines] = useState<WorkoutRoutine[]>(() => loadWorkoutRoutines(userId));

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDemoVideoOpen, setIsDemoVideoOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ActivityEntry | null>(null);
  const [presetDate, setPresetDate] = useState<string | undefined>(undefined);
  const [presetActivity, setPresetActivity] = useState<ActivityType | undefined>(undefined);
  const [presetMinutes, setPresetMinutes] = useState<number | undefined>(undefined);
  const [presetIntensity, setPresetIntensity] = useState<IntensityLevel | undefined>(undefined);
  const [presetNote, setPresetNote] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveEntries(userId, entries);
  }, [userId, entries]);

  useEffect(() => {
    saveGoals(userId, goals);
  }, [userId, goals]);

  useEffect(() => {
    saveBodyProfile(userId, profile);
  }, [userId, profile]);

  useEffect(() => {
    saveWellnessLogs(userId, wellnessMap);
  }, [userId, wellnessMap]);

  useEffect(() => {
    saveWorkoutRoutines(userId, routines);
  }, [userId, routines]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const todayWellness: DailyWellnessLog = useMemo(
    () =>
      wellnessMap[todayISO] ?? {
        date: todayISO,
        waterMl: 0,
        steps: 0,
        sleepHours: 7.5,
        focusRating: 4,
        completedStretches: [],
      },
    [wellnessMap, todayISO]
  );

  const weeklyStats = useMemo(
    () => computeWeeklyStats(entries, goals, profile, todayISO),
    [entries, goals, profile, todayISO]
  );

  const heatmapWeeks = useMemo(
    () => computeHeatmapWeeks(entries, 12, todayISO),
    [entries, todayISO]
  );

  const streaks = useMemo(() => computeStreaks(entries, todayISO), [entries, todayISO]);

  const smartAlerts = useMemo(
    () => generateSmartAlerts(entries, weeklyStats, streaks, goals, profile, todayISO),
    [entries, weeklyStats, streaks, goals, profile, todayISO]
  );

  const milestones = useMemo(
    () => computeMilestones(entries, weeklyStats, streaks, goals.weeklyMinutes),
    [entries, weeklyStats, streaks, goals.weeklyMinutes]
  );

  const personalRecords = useMemo(
    () => computePersonalRecords(entries, profile),
    [entries, profile]
  );

  const challenges = useMemo(
    () => computeWeeklyChallenges(entries, weeklyStats, todayWellness, goals, todayISO),
    [entries, weeklyStats, todayWellness, goals, todayISO]
  );

  function openAddModal(dateOverride?: string) {
    setEditingEntry(null);
    setPresetDate(dateOverride);
    setPresetActivity(undefined);
    setPresetMinutes(undefined);
    setPresetIntensity(undefined);
    setPresetNote(undefined);
    setIsFormOpen(true);
  }

  function openEditModal(entry: ActivityEntry) {
    setEditingEntry(entry);
    setPresetDate(undefined);
    setPresetActivity(undefined);
    setPresetMinutes(undefined);
    setPresetIntensity(undefined);
    setPresetNote(undefined);
    setIsFormOpen(true);
  }

  function openTimerLogModal(
    activity: ActivityType,
    minutes: number,
    intensity?: IntensityLevel,
    note?: string
  ) {
    setEditingEntry(null);
    setPresetDate(todayISO);
    setPresetActivity(activity);
    setPresetMinutes(minutes);
    setPresetIntensity(intensity);
    setPresetNote(note);
    setIsFormOpen(true);
  }

  function handleSaveEntry(
    payload: Omit<ActivityEntry, 'id' | 'createdAt'>,
    existingId?: string
  ) {
    if (existingId) {
      setEntries((prev) =>
        prev.map((item) => (item.id === existingId ? { ...item, ...payload } : item))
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

  function handleUpdateWellness(updated: DailyWellnessLog) {
    setWellnessMap((prev) => ({ ...prev, [todayISO]: updated }));
  }

  function handleResetSampleData() {
    setEntries(createSampleEntries(todayISO));
    setGoals(DEFAULT_GOALS);
    setProfile(DEFAULT_BODY_PROFILE);
    setRoutines(createDefaultRoutines());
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
    <div className="min-h-screen flex flex-col bg-black text-zinc-100 pb-20 md:pb-0">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenAddModal={() => openAddModal()}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {activeView === 'dashboard' && 'Daily Movement Dashboard'}
              {activeView === 'history' && 'Saved Activity History'}
              {activeView === 'timer' && 'Timer & Workout Routines'}
              {activeView === 'wellness' && 'Student Wellness & Challenges'}
              {activeView === 'profile' && 'Profile, Records & Report Card'}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              {activeView === 'dashboard' &&
                `Signed in as ${session.name} · Track your 7-day movement, calories, and consistency.`}
              {activeView === 'history' &&
                'Search, sort, filter, edit, export CSV, or restore JSON backups for your account.'}
              {activeView === 'timer' &&
                'Run a stopwatch with laps, countdown timer, intervals, or saved workout routines.'}
              {activeView === 'wellness' &&
                'Log hydration, daily steps, posture breaks, sleep, and track challenges & milestones.'}
              {activeView === 'profile' &&
                'Manage your account session, body metrics, planned rest days, and weekly report card.'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium text-zinc-400 tabular-nums shrink-0">
            <span>Today · {todayISO}</span>
            <span className="text-zinc-700" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onLogout}
              className="text-zinc-300 hover:text-rose-400 underline underline-offset-2"
            >
              Log Out
            </button>
          </div>
        </div>

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-4 py-3 text-sm font-medium text-emerald-200 flex items-center justify-between gap-3"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-200"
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
              todayWellness={todayWellness}
              onUpdateGoals={handleUpdateGoals}
              onOpenAddModal={(dateOverride) => openAddModal(dateOverride)}
              onOpenWellness={() => setActiveView('wellness')}
            />
            <HistorySection
              entries={entries}
              goals={goals}
              profile={profile}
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
            profile={profile}
            onEdit={openEditModal}
            onDelete={handleDeleteEntry}
            onOpenAddModal={() => openAddModal()}
            onResetSampleData={handleResetSampleData}
            onClearAllData={handleClearAllData}
            onRestoreBackup={handleRestoreBackup}
          />
        )}

        {activeView === 'timer' && (
          <MovementTimer
            routines={routines}
            onSaveRoutines={setRoutines}
            onLogSession={openTimerLogModal}
          />
        )}

        {activeView === 'wellness' && (
          <WellnessHub
            todayWellness={todayWellness}
            goals={goals}
            challenges={challenges}
            streaks={streaks}
            milestones={milestones}
            onUpdateWellness={handleUpdateWellness}
          />
        )}

        {activeView === 'profile' && (
          <ProfilePanel
            session={session}
            profile={profile}
            goals={goals}
            stats={weeklyStats}
            streaks={streaks}
            records={personalRecords}
            onUpdateProfile={setProfile}
            onUpdateGoals={setGoals}
            onLogout={onLogout}
          />
        )}
      </main>

      <footer className="border-t border-zinc-800 bg-zinc-950 py-5 px-4 sm:px-6 text-center text-xs text-zinc-500">
        <span>FitStreak · Signed in as {session.name} · Saved locally in your browser</span>
        <span className="mx-2 text-zinc-700" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => setIsDemoVideoOpen(true)}
          className="font-medium text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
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
        presetIntensity={presetIntensity}
        presetNote={presetNote}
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
