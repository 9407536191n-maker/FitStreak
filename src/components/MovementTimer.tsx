import { useEffect, useRef, useState } from 'react';
import { Check, Flag, Layers, Pause, Play, Plus, RotateCcw, Trash2, Volume2, VolumeX } from 'lucide-react';
import { ACTIVITY_OPTIONS, ActivityType, IntensityLevel, WorkoutRoutine } from '../types/activity';

interface MovementTimerProps {
  routines: WorkoutRoutine[];
  onSaveRoutines: (next: WorkoutRoutine[]) => void;
  onLogSession: (activity: ActivityType, minutes: number, intensity?: IntensityLevel, note?: string) => void;
}

type TimerMode = 'stopwatch' | 'countdown' | 'intervals';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playBeep(frequency: number = 780, durationMs: number = 180) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Ignore audio context restrictions
  }
}

export function MovementTimer({ routines, onSaveRoutines, onLogSession }: MovementTimerProps) {
  const [mode, setMode] = useState<TimerMode>('stopwatch');
  const [activity, setActivity] = useState<ActivityType>('Walking');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [isRunning, setIsRunning] = useState(false);
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [laps, setLaps] = useState<number[]>([]);

  const [countdownMinutes, setCountdownMinutes] = useState(20);
  const [workSeconds, setWorkSeconds] = useState(40);
  const [restSeconds, setRestSeconds] = useState(20);
  const [rounds, setRounds] = useState(6);

  // Routine Builder state
  const [showRoutineForm, setShowRoutineForm] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [routineActivity, setRoutineActivity] = useState<ActivityType>('Workout');
  const [routineMinutes, setRoutineMinutes] = useState('20');
  const [routineIntensity, setRoutineIntensity] = useState<IntensityLevel>('Moderate');
  const [routineSteps, setRoutineSteps] = useState('');

  const lastBeepPhaseRef = useRef<string>('');
  const countdownChimedRef = useRef(false);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 200);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const elapsedMs =
    accumulatedMs + (isRunning && startedAtMs !== null ? Math.max(0, nowMs - startedAtMs) : 0);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const loggedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  const countdownTotalSec = countdownMinutes * 60;
  const countdownRemainingSec = Math.max(0, countdownTotalSec - elapsedSeconds);
  const countdownFinished = mode === 'countdown' && elapsedSeconds >= countdownTotalSec;

  const cycleSeconds = workSeconds + restSeconds;
  const totalIntervalSeconds = cycleSeconds * rounds;
  const intervalsFinished = mode === 'intervals' && elapsedSeconds >= totalIntervalSeconds;
  const currentRoundIndex = Math.min(rounds - 1, Math.floor(elapsedSeconds / cycleSeconds));
  const secondInCycle = elapsedSeconds % cycleSeconds;
  const isWorkPhase = secondInCycle < workSeconds;
  const phaseRemainingSec = isWorkPhase
    ? workSeconds - secondInCycle
    : cycleSeconds - secondInCycle;

  useEffect(() => {
    if (!isRunning || !soundEnabled) return;

    if (mode === 'countdown' && countdownFinished && !countdownChimedRef.current) {
      countdownChimedRef.current = true;
      playBeep(880, 280);
    }

    if (mode === 'intervals') {
      const phaseKey = intervalsFinished
        ? 'done'
        : `${currentRoundIndex}-${isWorkPhase ? 'work' : 'rest'}`;
      if (lastBeepPhaseRef.current && lastBeepPhaseRef.current !== phaseKey) {
        playBeep(isWorkPhase ? 880 : 540, 180);
      }
      lastBeepPhaseRef.current = phaseKey;
    }
  }, [
    isRunning,
    soundEnabled,
    mode,
    countdownFinished,
    intervalsFinished,
    currentRoundIndex,
    isWorkPhase,
  ]);

  function handleModeChange(nextMode: TimerMode) {
    handleReset();
    setMode(nextMode);
  }

  function handleStartPause() {
    if (isRunning) {
      const current = Date.now();
      setAccumulatedMs(
        (prev) => prev + (startedAtMs !== null ? Math.max(0, current - startedAtMs) : 0)
      );
      setStartedAtMs(null);
      setIsRunning(false);
    } else {
      const current = Date.now();
      setNowMs(current);
      setStartedAtMs(current);
      setIsRunning(true);
    }
  }

  function handleReset() {
    setIsRunning(false);
    setStartedAtMs(null);
    setAccumulatedMs(0);
    setLaps([]);
    lastBeepPhaseRef.current = '';
    countdownChimedRef.current = false;
  }

  function handleAddLap() {
    if (elapsedSeconds === 0) return;
    setLaps((prev) => [elapsedSeconds, ...prev]);
  }

  function handleCompleteAndLog() {
    const minsToLog = loggedMinutes;
    handleReset();
    onLogSession(activity, minsToLog);
  }

  function handleCreateRoutine(e: React.FormEvent) {
    e.preventDefault();
    const mins = Math.max(1, Math.min(360, Math.round(Number(routineMinutes) || 15)));
    const name = routineName.trim();
    if (!name) return;

    const newRoutine: WorkoutRoutine = {
      id: `rtn-${Date.now()}`,
      name,
      activity: routineActivity,
      minutes: mins,
      intensity: routineIntensity,
      stepsText: routineSteps.trim() || `${mins}-minute guided ${routineActivity.toLowerCase()}`,
    };
    onSaveRoutines([newRoutine, ...routines]);
    setRoutineName('');
    setRoutineSteps('');
    setShowRoutineForm(false);
  }

  function handleLoadRoutineToTimer(rtn: WorkoutRoutine) {
    handleReset();
    setActivity(rtn.activity);
    setMode('countdown');
    setCountdownMinutes(rtn.minutes);
  }

  const displayClock =
    mode === 'stopwatch'
      ? formatClock(elapsedSeconds)
      : mode === 'countdown'
        ? formatClock(countdownRemainingSec)
        : intervalsFinished
          ? '00:00'
          : formatClock(phaseRemainingSec);

  const progressPct =
    mode === 'countdown' && countdownTotalSec > 0
      ? Math.min(100, Math.round((elapsedSeconds / countdownTotalSec) * 100))
      : mode === 'intervals' && totalIntervalSeconds > 0
        ? Math.min(100, Math.round((elapsedSeconds / totalIntervalSeconds) * 100))
        : null;

  return (
    <div className="space-y-6">
      <section className="max-w-3xl mx-auto bg-zinc-950 border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Movement Timer
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Stopwatch, countdown goal, or interval circuit with one-tap logging
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-zinc-900 rounded-lg border border-zinc-800">
              {(
                [
                  { id: 'stopwatch', label: 'Stopwatch' },
                  { id: 'countdown', label: 'Countdown' },
                  { id: 'intervals', label: 'Intervals' },
                ] as { id: TimerMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeChange(item.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mode === item.id
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'Mute timer chime' : 'Enable timer chime'}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-500" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mode === 'countdown' && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-medium text-zinc-400">Target Duration</span>
            <div className="flex items-center gap-1.5">
              {[10, 15, 20, 30, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={isRunning || elapsedSeconds > 0}
                  onClick={() => setCountdownMinutes(mins)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                    countdownMinutes === mins
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'intervals' && (
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-black border border-zinc-800">
            <div>
              <label htmlFor="int-work" className="block text-[11px] font-medium text-zinc-400">
                Move (sec)
              </label>
              <input
                id="int-work"
                type="number"
                min={10}
                max={300}
                step={5}
                disabled={isRunning || elapsedSeconds > 0}
                value={workSeconds}
                onChange={(e) => setWorkSeconds(Math.max(10, Math.min(300, Number(e.target.value) || 40)))}
                className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-800 bg-zinc-950 text-sm font-mono text-white tabular-nums disabled:opacity-60"
              />
            </div>
            <div>
              <label htmlFor="int-rest" className="block text-[11px] font-medium text-zinc-400">
                Rest (sec)
              </label>
              <input
                id="int-rest"
                type="number"
                min={5}
                max={180}
                step={5}
                disabled={isRunning || elapsedSeconds > 0}
                value={restSeconds}
                onChange={(e) => setRestSeconds(Math.max(5, Math.min(180, Number(e.target.value) || 20)))}
                className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-800 bg-zinc-950 text-sm font-mono text-white tabular-nums disabled:opacity-60"
              />
            </div>
            <div>
              <label htmlFor="int-rounds" className="block text-[11px] font-medium text-zinc-400">
                Rounds
              </label>
              <input
                id="int-rounds"
                type="number"
                min={1}
                max={20}
                disabled={isRunning || elapsedSeconds > 0}
                value={rounds}
                onChange={(e) => setRounds(Math.max(1, Math.min(20, Number(e.target.value) || 6)))}
                className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-800 bg-zinc-950 text-sm font-mono text-white tabular-nums disabled:opacity-60"
              />
            </div>
          </div>
        )}

        <div>
          <span className="block text-xs font-medium text-zinc-400 mb-2">
            Select Activity
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ACTIVITY_OPTIONS.map((opt) => {
              const isSelected = activity === opt.type;
              return (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => setActivity(opt.type)}
                  aria-pressed={isSelected}
                  className={`min-h-[42px] px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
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
        </div>

        <div
          className={`py-8 px-4 rounded-xl border text-center space-y-3 transition-colors ${
            mode === 'intervals' && isRunning && !intervalsFinished
              ? isWorkPhase
                ? 'bg-emerald-950/35 border-emerald-500/40'
                : 'bg-amber-950/35 border-amber-500/40'
              : 'bg-black border-zinc-800'
          }`}
        >
          <p className="text-xs font-semibold text-zinc-400">
            {mode === 'intervals'
              ? intervalsFinished
                ? `${activity} · Circuit Complete!`
                : `Round ${currentRoundIndex + 1} of ${rounds} · ${isWorkPhase ? 'MOVE' : 'REST'}`
              : mode === 'countdown'
                ? countdownFinished
                  ? `${activity} · ${countdownMinutes}-min Target Reached!`
                  : `${activity} · ${countdownMinutes}-min Countdown`
                : `${activity} · ${isRunning ? 'Running' : elapsedSeconds > 0 ? 'Paused' : 'Ready'}`}
          </p>
          <p
            aria-live="polite"
            className="font-mono text-5xl sm:text-6xl font-semibold tracking-tight text-white tabular-nums"
          >
            {displayClock}
          </p>

          {progressPct !== null && (
            <div className="max-w-xs mx-auto pt-2 space-y-1.5">
              <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-xs text-zinc-400 tabular-nums">
                Elapsed: {formatClock(elapsedSeconds)} · {progressPct}% complete
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleStartPause}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 active:scale-[0.98] transition-all"
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>{elapsedSeconds > 0 ? 'Resume' : 'Start Timer'}</span>
              </>
            )}
          </button>

          {mode === 'stopwatch' && isRunning && (
            <button
              type="button"
              onClick={handleAddLap}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg border border-zinc-800 bg-zinc-900 text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              <span>Split Lap</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            disabled={elapsedSeconds === 0 && !isRunning}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg border border-zinc-800 bg-zinc-900 text-sm font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset</span>
          </button>

          {elapsedSeconds > 0 && (
            <button
              type="button"
              onClick={handleCompleteAndLog}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-zinc-100 text-black text-sm font-semibold hover:bg-white transition-colors"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Log {loggedMinutes} min Session</span>
            </button>
          )}
        </div>

        {mode === 'stopwatch' && laps.length > 0 && (
          <div className="pt-3 border-t border-zinc-800">
            <p className="text-xs font-medium text-zinc-400 mb-2">Recorded Laps</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {laps.map((lapSec, idx) => (
                <div
                  key={`${lapSec}-${idx}`}
                  className="px-3 py-2 rounded-lg bg-black border border-zinc-800 flex items-center justify-between text-xs tabular-nums"
                >
                  <span className="text-zinc-500">Lap {laps.length - idx}</span>
                  <span className="font-mono font-semibold text-white">
                    {formatClock(lapSec)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Custom Workout Routine Builder */}
      <section className="max-w-3xl mx-auto bg-zinc-950 border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Custom Workout Routines
              </h3>
              <p className="text-xs text-zinc-400">
                Save reusable student routines—load into timer or log in one click
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRoutineForm((v) => !v)}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto min-h-[40px] px-3.5 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showRoutineForm ? 'Close Builder' : 'New Routine'}</span>
          </button>
        </div>

        {showRoutineForm && (
          <form onSubmit={handleCreateRoutine} className="p-4 rounded-xl border border-zinc-800 bg-black space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="rtn-name" className="block text-xs text-zinc-400">
                  Routine Name
                </label>
                <input
                  id="rtn-name"
                  type="text"
                  required
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  placeholder="e.g. Pre-Dinner Skipping & Core"
                  className="mt-1 w-full min-h-[40px] px-3 rounded-lg border border-zinc-800 bg-zinc-950 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="rtn-mins" className="block text-xs text-zinc-400">
                  Minutes
                </label>
                <input
                  id="rtn-mins"
                  type="number"
                  min={1}
                  max={360}
                  value={routineMinutes}
                  onChange={(e) => setRoutineMinutes(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-lg border border-zinc-800 bg-zinc-950 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rtn-act" className="block text-xs text-zinc-400">
                  Category
                </label>
                <select
                  id="rtn-act"
                  value={routineActivity}
                  onChange={(e) => setRoutineActivity(e.target.value as ActivityType)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-lg border border-zinc-800 bg-zinc-950 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  {ACTIVITY_OPTIONS.map((a) => (
                    <option key={a.type} value={a.type}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rtn-int" className="block text-xs text-zinc-400">
                  Intensity
                </label>
                <select
                  id="rtn-int"
                  value={routineIntensity}
                  onChange={(e) => setRoutineIntensity(e.target.value as IntensityLevel)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-lg border border-zinc-800 bg-zinc-950 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Light">Light</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Vigorous">Vigorous</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rtn-steps" className="block text-xs text-zinc-400">
                Exercises / Notes
              </label>
              <input
                id="rtn-steps"
                type="text"
                value={routineSteps}
                onChange={(e) => setRoutineSteps(e.target.value)}
                placeholder="e.g. Warm-up · 3 sets pushups · 2 min plank"
                className="mt-1 w-full min-h-[40px] px-3 rounded-lg border border-zinc-800 bg-zinc-950 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
            >
              Save Routine
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {routines.map((rtn) => (
            <div
              key={rtn.id}
              className="rounded-xl border border-zinc-800 bg-black p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-white">{rtn.name}</h4>
                  <button
                    type="button"
                    onClick={() => onSaveRoutines(routines.filter((r) => r.id !== rtn.id))}
                    aria-label={`Delete routine ${rtn.name}`}
                    className="p-1 text-zinc-600 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1 text-xs text-emerald-400 font-mono tabular-nums">
                  {rtn.activity} · {rtn.minutes} min · {rtn.intensity}
                </p>
                <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">{rtn.stepsText}</p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-zinc-900">
                <button
                  type="button"
                  onClick={() => handleLoadRoutineToTimer(rtn)}
                  className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  Load Timer
                </button>
                <button
                  type="button"
                  onClick={() => onLogSession(rtn.activity, rtn.minutes, rtn.intensity, rtn.name)}
                  className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
                >
                  Quick Log
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
