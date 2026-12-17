const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return formatLocalDateISO(new Date());
}

export function parseLocalISO(iso: string): Date | null {
  const match = ISO_DATE_RE.exec(iso.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
}

export function isValidCalendarDate(iso: string): boolean {
  return parseLocalISO(iso) !== null;
}

export function addDaysISO(iso: string, deltaDays: number): string {
  const parsed = parseLocalISO(iso);
  if (!parsed) return iso;
  parsed.setDate(parsed.getDate() + deltaDays);
  return formatLocalDateISO(parsed);
}

/**
 * Returns (laterISO - earlierISO) in whole calendar days using UTC midnight
 * so daylight saving transitions never cause off-by-one counts.
 */
export function diffDaysISO(laterISO: string, earlierISO: string): number {
  const later = parseLocalISO(laterISO);
  const earlier = parseLocalISO(earlierISO);
  if (!later || !earlier) return 0;

  const laterUTC = Date.UTC(later.getFullYear(), later.getMonth(), later.getDate());
  const earlierUTC = Date.UTC(earlier.getFullYear(), earlier.getMonth(), earlier.getDate());
  return Math.round((laterUTC - earlierUTC) / 86_400_000);
}

export function getLastNDaysISO(days: number, todayISO: string = getTodayISO()): string[] {
  const result: string[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    result.push(addDaysISO(todayISO, -offset));
  }
  return result;
}

export function formatDisplayDate(iso: string, todayISO: string = getTodayISO()): string {
  const parsed = parseLocalISO(iso);
  if (!parsed) return iso;

  if (iso === todayISO) return 'Today';
  if (iso === addDaysISO(todayISO, -1)) return 'Yesterday';

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: parsed.getFullYear() !== parseLocalISO(todayISO)?.getFullYear() ? 'numeric' : undefined,
  });
}

export function formatShortWeekday(iso: string): string {
  const parsed = parseLocalISO(iso);
  if (!parsed) return '';
  return parsed.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatMonthDay(iso: string): string {
  const parsed = parseLocalISO(iso);
  if (!parsed) return iso;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
