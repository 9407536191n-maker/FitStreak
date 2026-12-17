# FitStreak — Student Fitness and Activity Tracker

FitStreak is a responsive, browser-based physical activity tracker designed to help students visualize daily movement, break up long hours of school, tuition, and screen time, and work toward weekly active-minute and consistency goals.

## Features

- **F1 — Add Activity Entries with Validation**: Log activity date, category (`Walking`, `Cycling`, `Running`, `Sports`, `Workout`, `Yoga`, `Swimming`, `Dance`), active minutes, effort intensity (`Light`, `Moderate`, `Vigorous`), post-activity energy rating (`1–5`), quick-fill student templates, and optional notes. Validates against blank fields, non-positive or unrealistic minutes, and invalid or future dates.
- **F2 — Saved Browser History**: Displays all logged records sorted newest first and persists all entries and weekly goals locally in `localStorage` with no login or backend server required.
- **F3 — Edit & Delete Records**: Edit any saved activity or delete entries with confirmation; dashboard metrics, charts, goal progress, streaks, and alerts recalculate immediately.
- **F4 — Search, Sort & Filter**: Filter records by activity category, date presets (`All`, `7 Days`, `30 Days`, `Custom` date range), live keyword search, and sort order (`Newest`, `Oldest`, `Longest Duration`, `Highest Energy`), plus CSV export and JSON backup/restore.
- **F5 — Weekly Targets & Analytics Dashboard**: Set custom weekly active-minutes and active-days targets; compare week-over-week deltas; explore **Minutes & Energy by Activity Type**, **7-Day Intensity Mix**, **Daily Movement** bars, and an interactive **12-Week Consistency Heatmap**.
- **F6 — Smart Alerts**: Dynamic alerts powered by actual dates and weekly totals, including inactivity reminders (e.g., *"No activity logged for 3 days. Time to move!"*), remaining goal calculations (e.g., *"You’re 120 minutes short of this week’s goal."*), and energy correlation insights.
- **Bonus Features**:
  - **Multi-Mode Movement Timer**: Stopwatch with split laps, Countdown goal timer with Web Audio chime, and configurable Study-Break Interval circuit (`Move` / `Rest` / `Rounds`) with one-tap session logging.
  - **Streaks & Milestones**: Tracks current and longest consecutive-day streaks alongside six student movement milestones.

## Tech Stack & Libraries

- **React 19** & **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Lucide React** (icons)
- **Browser `localStorage` & Web Audio API**

## Running Locally

```bash
npm install
npm run dev
```
