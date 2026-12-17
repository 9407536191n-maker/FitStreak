import { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, RotateCcw, Square, Volume2, VolumeX, X } from 'lucide-react';

interface DemoVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Chapter {
  id: string;
  startSec: number;
  endSec: number;
  tag: string;
  title: string;
  bullets: string[];
  narration: string;
  visualType: 'problem' | 'audience' | 'features' | 'architecture' | 'next';
}

const TOTAL_DURATION_SEC = 180;

const CHAPTERS: Chapter[] = [
  {
    id: 'intro',
    startSec: 0,
    endSec: 20,
    tag: '0:00 – 0:20 · Problem',
    title: 'Making Student Movement Visible',
    bullets: [
      'Students spend 8–10+ hours in school, tuition, and on screens',
      'Daily inactivity goes unnoticed without a simple movement log',
      'FitStreak turns small daily activities into visible weekly progress',
    ],
    narration:
      'Hi, I built FitStreak, a fitness and activity tracker for students. Between school, tuition, and screens, students often lose track of how little they move. FitStreak makes daily movement visible in seconds.',
    visualType: 'problem',
  },
  {
    id: 'audience',
    startSec: 20,
    endSec: 50,
    tag: '0:20 – 0:50 · Who It Helps',
    title: 'Zero Sign-Up. Laptop & Phone Ready.',
    bullets: [
      'Built for school & college students on any browser or small phone',
      'No login or backend server—data persists in browser localStorage',
      'Smart alerts detect 3-day inactivity & calculate exact weekly goal gaps',
    ],
    narration:
      'FitStreak helps students build healthy movement habits with zero friction. Anyone with the link can open it on a laptop or phone without creating an account. Smart alerts immediately highlight inactivity gaps and remaining weekly goal minutes.',
    visualType: 'audience',
  },
  {
    id: 'features',
    startSec: 50,
    endSec: 120,
    tag: '0:50 – 2:00 · Six Core Features',
    title: 'Add, Persist, Edit, Filter, Goal Dashboard & Alerts',
    bullets: [
      'F1 Add & Validate: Rejects blank fields, negative minutes & future dates',
      'F2 & F3 History: Newest-first localStorage log with live Edit & Delete',
      'F4 Filter & Search: Category, date range, keyword search & JSON/CSV export',
      'F5 & F6 Dashboard: 7-day charts, 12-week heatmap, timer & smart alerts',
    ],
    narration:
      'Here are all six required features working together. First, adding an entry validates every field and blocks negative numbers or future dates. Second, saved history persists newest-first across browser refreshes. Third, editing or deleting updates every chart and alert live. Fourth, users can search and filter by category or custom date range. Fifth, the dashboard tracks weekly targets, active days, activity charts, and a twelve-week heatmap. Sixth, smart alerts recalculate automatically—plus a built-in movement timer and milestones.',
    visualType: 'features',
  },
  {
    id: 'tech',
    startSec: 120,
    endSec: 160,
    tag: '2:00 – 2:40 · Build & Bug Solved',
    title: 'React, TypeScript, Tailwind & Timezone-Safe Dates',
    bullets: [
      'Built with React 19, TypeScript, Tailwind CSS v4, Vite & Lucide Icons',
      'Problem Solved: Fixed UTC vs. local timezone off-by-one date drift',
      'Pure local YYYY-MM-DD parsing keeps 7-day totals & streaks exact',
    ],
    narration:
      'I built FitStreak using React, TypeScript, Tailwind CSS, and Vite with browser localStorage. One tricky problem I solved was timezone date drift. JavaScript Date parsing defaults to UTC midnight, which can shift workouts across days in local timezones. I built pure local calendar parsing so 7-day windows and three-day inactivity alerts stay exact.',
    visualType: 'architecture',
  },
  {
    id: 'next',
    startSec: 160,
    endSec: 180,
    tag: '2:40 – 3:00 · What’s Next',
    title: 'Future Roadmap for Student Wellness',
    bullets: [
      'Browser reminders for scheduled study-break stretches',
      'Optional import from phone step counters & smartwatches',
      'Privacy-safe friendly step challenges with classmates',
    ],
    narration:
      'Next, I would add browser reminders for study breaks, optional phone step-counter import, and privacy-first challenges with classmates. Thanks for watching the three-minute FitStreak walkthrough!',
    visualType: 'next',
  },
];

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.min(TOTAL_DURATION_SEC, Math.floor(sec)));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getChapterAt(sec: number): Chapter {
  return (
    CHAPTERS.find((c) => sec >= c.startSec && sec < c.endSec) ??
    CHAPTERS[CHAPTERS.length - 1]
  );
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function renderVideoFrame(ctx: CanvasRenderingContext2D, currentSec: number) {
  const width = 1280;
  const height = 720;
  const chapter = getChapterAt(currentSec);
  const chapterElapsed = currentSec - chapter.startSec;
  const chapterDuration = chapter.endSec - chapter.startSec;
  const chapterProgress = Math.min(1, Math.max(0, chapterElapsed / chapterDuration));

  // Background Canvas
  ctx.fillStyle = '#F7F8FA';
  ctx.fillRect(0, 0, width, height);

  // Top Header Strip
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, 74);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 73, width, 1);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 28px Outfit, system-ui, sans-serif';
  ctx.fillText('FitStreak', 48, 47);

  ctx.fillStyle = '#059669';
  ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText(chapter.tag, 220, 46);

  ctx.fillStyle = '#475569';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  const timeLabel = `${formatMMSS(currentSec)} / 03:00`;
  const timeW = ctx.measureText(timeLabel).width;
  ctx.fillText(timeLabel, width - 48 - timeW, 46);

  // Left Column: Chapter Title & Bullets
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 38px Outfit, system-ui, sans-serif';
  const words = chapter.title.split(' ');
  let line = '';
  let titleY = 148;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > 560) {
      ctx.fillText(line, 48, titleY);
      line = word;
      titleY += 46;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, 48, titleY);
  }

  // Bullet Points with progressive reveal
  let bulletY = titleY + 56;
  chapter.bullets.forEach((bullet, idx) => {
    const threshold = idx * 0.18;
    const alpha = Math.min(1, Math.max(0.25, (chapterProgress - threshold) * 4));
    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.fillStyle = '#059669';
    drawRoundedRect(ctx, 48, bulletY - 14, 10, 10, 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.font = '500 21px "DM Sans", system-ui, sans-serif';
    const bWords = bullet.split(' ');
    let bLine = '';
    for (const bw of bWords) {
      const test = bLine ? `${bLine} ${bw}` : bw;
      if (ctx.measureText(test).width > 540) {
        ctx.fillText(bLine, 72, bulletY);
        bLine = bw;
        bulletY += 28;
      } else {
        bLine = test;
      }
    }
    if (bLine) {
      ctx.fillText(bLine, 72, bulletY);
    }
    bulletY += 46;
    ctx.restore();
  });

  // Right Column: Live Visual Mockup Card
  const cardX = 656;
  const cardY = 112;
  const cardW = 576;
  const cardH = 440;

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (chapter.visualType === 'problem') {
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px Outfit, system-ui, sans-serif';
    ctx.fillText('Typical Student Day vs. Movement', cardX + 28, cardY + 46);

    const bars = [
      { label: 'School & Classes', hrs: 6.5, color: '#94A3B8' },
      { label: 'Tuition & Homework', hrs: 3.0, color: '#64748B' },
      { label: 'Screens & Study', hrs: 2.5, color: '#CBD5E1' },
      { label: 'Active Movement', hrs: 0.5, color: '#059669' },
    ];
    bars.forEach((b, i) => {
      const y = cardY + 95 + i * 78;
      ctx.fillStyle = '#334155';
      ctx.font = '600 17px "DM Sans", sans-serif';
      ctx.fillText(`${b.label}`, cardX + 28, y);
      ctx.fillStyle = '#0F172A';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillText(`${b.hrs} hrs/day`, cardX + cardW - 140, y);

      ctx.fillStyle = '#F1F5F9';
      drawRoundedRect(ctx, cardX + 28, y + 14, cardW - 56, 22, 6);
      ctx.fill();

      const fillW = Math.max(18, ((b.hrs / 7) * (cardW - 56)) * Math.min(1, chapterProgress * 2.5));
      ctx.fillStyle = b.color;
      drawRoundedRect(ctx, cardX + 28, y + 14, fillW, 22, 6);
      ctx.fill();
    });
  } else if (chapter.visualType === 'audience') {
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px Outfit, system-ui, sans-serif';
    ctx.fillText('Live Smart Alerts (Auto-Detected)', cardX + 28, cardY + 46);

    // Alert 1
    ctx.fillStyle = '#FFFBEB';
    drawRoundedRect(ctx, cardX + 28, cardY + 76, cardW - 56, 98, 12);
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 16px "DM Sans", sans-serif';
    ctx.fillText('Movement Reminder', cardX + 48, cardY + 108);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 19px "DM Sans", sans-serif';
    ctx.fillText('No activity logged for 3 days. Time to move!', cardX + 48, cardY + 142);

    // Alert 2
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRect(ctx, cardX + 28, cardY + 194, cardW - 56, 98, 12);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px "DM Sans", sans-serif';
    ctx.fillText('Weekly Goal Gap', cardX + 48, cardY + 226);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 19px "DM Sans", sans-serif';
    ctx.fillText('You’re 120 minutes short of this week’s goal.', cardX + 48, cardY + 260);

    // Goal Bar
    ctx.fillStyle = '#475569';
    ctx.font = '500 16px "DM Sans", sans-serif';
    ctx.fillText('Last 7 Days Progress: 180 / 300 min (60%)', cardX + 28, cardY + 340);
    ctx.fillStyle = '#E2E8F0';
    drawRoundedRect(ctx, cardX + 28, cardY + 356, cardW - 56, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#059669';
    drawRoundedRect(ctx, cardX + 28, cardY + 356, (cardW - 56) * 0.6, 20, 10);
    ctx.fill();
  } else if (chapter.visualType === 'features') {
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px Outfit, system-ui, sans-serif';
    ctx.fillText('Minutes by Activity & 12-Week Heatmap', cardX + 28, cardY + 46);

    const acts = [
      { name: 'Sports', min: 50, color: '#7C3AED' },
      { name: 'Cycling', min: 75, color: '#0284C7' },
      { name: 'Walking', min: 45, color: '#059669' },
      { name: 'Yoga', min: 40, color: '#0D9488' },
    ];
    acts.forEach((a, idx) => {
      const y = cardY + 86 + idx * 54;
      ctx.fillStyle = '#334155';
      ctx.font = '600 16px "DM Sans", sans-serif';
      ctx.fillText(a.name, cardX + 28, y);
      ctx.fillStyle = '#0F172A';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText(`${a.min} min`, cardX + cardW - 105, y);

      ctx.fillStyle = '#F1F5F9';
      drawRoundedRect(ctx, cardX + 28, y + 10, cardW - 56, 14, 7);
      ctx.fill();
      const anim = Math.min(1, chapterProgress * 3);
      ctx.fillStyle = a.color;
      drawRoundedRect(ctx, cardX + 28, y + 10, ((a.min / 85) * (cardW - 56)) * anim, 14, 7);
      ctx.fill();
    });

    // Mini Heatmap Grid
    ctx.fillStyle = '#475569';
    ctx.font = '600 15px "DM Sans", sans-serif';
    ctx.fillText('12-Week Consistency Grid', cardX + 28, cardY + 322);
    const colors = ['#F1F5F9', '#A7F3D0', '#34D399', '#059669'];
    for (let col = 0; col < 12; col++) {
      for (let row = 0; row < 4; row++) {
        const tier = (col * 3 + row * 5) % 4;
        ctx.fillStyle = colors[tier];
        drawRoundedRect(ctx, cardX + 28 + col * 24, cardY + 338 + row * 22, 18, 18, 4);
        ctx.fill();
      }
    }
  } else if (chapter.visualType === 'architecture') {
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px Outfit, system-ui, sans-serif';
    ctx.fillText('Timezone-Safe Date Engineering', cardX + 28, cardY + 46);

    // Bad vs Good Box
    ctx.fillStyle = '#FEF2F2';
    drawRoundedRect(ctx, cardX + 28, cardY + 80, cardW - 56, 120, 12);
    ctx.fill();
    ctx.fillStyle = '#991B1B';
    ctx.font = 'bold 17px "DM Sans", sans-serif';
    ctx.fillText('Bug: new Date("2026-12-16") parses as UTC midnight', cardX + 46, cardY + 118);
    ctx.fillStyle = '#7F1D1D';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText('Shifts activity -1 day in local timezones', cardX + 46, cardY + 154);

    ctx.fillStyle = '#ECFDF5';
    drawRoundedRect(ctx, cardX + 28, cardY + 224, cardW - 56, 140, 12);
    ctx.fill();
    ctx.fillStyle = '#065F46';
    ctx.font = 'bold 17px "DM Sans", sans-serif';
    ctx.fillText('Fix: Pure Local Calendar Math (parseLocalISO)', cardX + 46, cardY + 262);
    ctx.fillStyle = '#047857';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText('diffDaysISO(today, lastDate) === exact days', cardX + 46, cardY + 298);
    ctx.fillText('100% DST-safe 7-day windows & streaks', cardX + 46, cardY + 330);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px Outfit, system-ui, sans-serif';
    ctx.fillText('Next Milestones for FitStreak', cardX + 28, cardY + 46);

    const roadmap = [
      { title: '1. Study-Break Reminders', desc: 'Gentle browser alerts between study blocks' },
      { title: '2. Step Counter Import', desc: 'Sync daily steps from phone health exports' },
      { title: '3. Class Challenges', desc: 'Privacy-first weekly movement goals with peers' },
    ];
    roadmap.forEach((r, idx) => {
      const y = cardY + 88 + idx * 108;
      ctx.fillStyle = '#F8FAFC';
      drawRoundedRect(ctx, cardX + 28, y, cardW - 56, 86, 12);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();

      ctx.fillStyle = '#059669';
      ctx.font = 'bold 18px "DM Sans", sans-serif';
      ctx.fillText(r.title, cardX + 48, y + 34);
      ctx.fillStyle = '#475569';
      ctx.font = '500 16px "DM Sans", sans-serif';
      ctx.fillText(r.desc, cardX + 48, y + 62);
    });
  }

  // Subtitle / Caption Bar at Bottom
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, 48, 582, width - 96, 98, 12);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  const capWords = chapter.narration.split(' ');
  const capLines: string[] = [];
  let capLine = '';
  for (const w of capWords) {
    const test = capLine ? `${capLine} ${w}` : w;
    if (ctx.measureText(test).width > width - 160) {
      capLines.push(capLine);
      capLine = w;
    } else {
      capLine = test;
    }
  }
  if (capLine) capLines.push(capLine);

  capLines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, 76, 616 + idx * 24);
  });

  // Bottom Video Scrubber Track inside Canvas
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, height - 6, width, 6);
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, height - 6, (currentSec / TOTAL_DURATION_SEC) * width, 6);
}

export function DemoVideoModal({ isOpen, onClose }: DemoVideoModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const lastSpokenChapterRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      setIsRecording(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }
    setCurrentSec(0);
    lastSpokenChapterRef.current = null;
  }, [isOpen]);

  // Render current canvas frame whenever currentSec changes
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderVideoFrame(ctx, currentSec);
  }, [isOpen, currentSec]);

  // Speak chapter narration when entering a new chapter during playback
  useEffect(() => {
    if (!isOpen || !isPlaying || !voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const chapter = getChapterAt(currentSec);
    if (lastSpokenChapterRef.current !== chapter.id) {
      lastSpokenChapterRef.current = chapter.id;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(chapter.narration);
      utterance.rate = 1.02;
      window.speechSynthesis.speak(utterance);
    }
  }, [isOpen, isPlaying, voiceEnabled, currentSec]);

  // Animation loop
  useEffect(() => {
    if (!isOpen || !isPlaying) {
      lastFrameTimeRef.current = null;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      return;
    }

    function tick(now: number) {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const dt = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;

      setCurrentSec((prev) => {
        const next = prev + dt;
        if (next >= TOTAL_DURATION_SEC) {
          setIsPlaying(false);
          if (recorderRef.current && recorderRef.current.state === 'recording') {
            recorderRef.current.stop();
          }
          return TOTAL_DURATION_SEC;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isOpen, isPlaying]);

  function togglePlay() {
    if (currentSec >= TOTAL_DURATION_SEC) {
      setCurrentSec(0);
      lastSpokenChapterRef.current = null;
    }
    setIsPlaying((prev) => {
      const next = !prev;
      if (!next && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  }

  function handleRestart() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    lastSpokenChapterRef.current = null;
    setCurrentSec(0);
    setIsPlaying(true);
  }

  function handleStartRecording() {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setStatusNote('Your browser does not support in-browser WebM recording.');
      return;
    }

    const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    try {
      const stream = canvas.captureStream(30);
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'fitstreak-explanation-3min.webm';
        link.click();
        URL.revokeObjectURL(url);
        setIsRecording(false);
        setStatusNote('Downloaded fitstreak-explanation-3min.webm');
      };

      recorderRef.current = recorder;
      lastSpokenChapterRef.current = null;
      setCurrentSec(0);
      setIsRecording(true);
      setIsPlaying(true);
      setStatusNote('Recording 3:00 walkthrough video... You can click Stop & Save anytime.');
      recorder.start(500);
    } catch {
      setStatusNote('Could not start video recording in this browser context.');
    }
  }

  function handleStopRecording() {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setIsPlaying(false);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  if (!isOpen) return null;

  const activeChapter = getChapterAt(currentSec);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-video-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isRecording) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-zinc-950 rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden max-h-[94vh] flex flex-col">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
          <div>
            <h2 id="demo-video-title" className="font-display text-lg font-bold text-white">
              3-Minute Explanation Video Studio
            </h2>
            <p className="text-xs text-zinc-400">
              Exact 03:00 walkthrough covering problem, all 6 features, build details &amp; next steps
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isRecording) handleStopRecording();
              onClose();
            }}
            aria-label="Close video player"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* HD Video Canvas */}
          <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black">
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              className="w-full aspect-video block"
            />
          </div>

          {/* Scrubber & Chapter Jump Buttons */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-medium text-zinc-300 tabular-nums w-12">
                {formatMMSS(currentSec)}
              </span>
              <input
                type="range"
                min={0}
                max={TOTAL_DURATION_SEC}
                step={0.5}
                value={currentSec}
                disabled={isRecording}
                onChange={(e) => {
                  lastSpokenChapterRef.current = null;
                  setCurrentSec(Number(e.target.value));
                }}
                aria-label="Seek video timeline"
                className="flex-1 accent-emerald-500"
              />
              <span className="font-mono text-xs font-medium text-zinc-400 tabular-nums w-12 text-right">
                03:00
              </span>
            </div>

            <div className="flex items-center flex-wrap gap-1.5">
              {CHAPTERS.map((chap) => (
                <button
                  key={chap.id}
                  type="button"
                  disabled={isRecording}
                  onClick={() => {
                    lastSpokenChapterRef.current = null;
                    setCurrentSec(chap.startSec);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50 ${
                    activeChapter.id === chap.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  {formatMMSS(chap.startSec)} {chap.visualType === 'problem' ? 'Intro' : chap.visualType === 'audience' ? 'Who It Helps' : chap.visualType === 'features' ? '6 Features' : chap.visualType === 'architecture' ? 'Build' : 'Next'}
                </button>
              ))}
            </div>
          </div>

          {statusNote && (
            <p className="text-xs font-medium text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-3 py-2">
              {statusNote}
            </p>
          )}

          {/* Playback & Export Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                disabled={isRecording}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 disabled:opacity-50"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Play 3:00 Demo</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                disabled={isRecording}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-sm font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Restart</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setVoiceEnabled((v) => {
                    if (v && 'speechSynthesis' in window) window.speechSynthesis.cancel();
                    return !v;
                  });
                }}
                aria-label={voiceEnabled ? 'Mute voiceover' : 'Enable voiceover'}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                {voiceEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>Voice On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                    <span>Voice Off</span>
                  </>
                )}
              </button>
            </div>

            <div>
              {!isRecording ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-zinc-100 text-black text-sm font-semibold hover:bg-white"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Record &amp; Download (.webm)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-500"
                >
                  <Square className="w-4 h-4" aria-hidden="true" />
                  <span>Stop &amp; Save Video</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
