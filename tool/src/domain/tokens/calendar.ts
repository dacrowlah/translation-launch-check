const DAY_MS = 86_400_000;
const LOOKAHEAD_YEARS = 8;
const RECENT_DAYS = 30;

const parts = (date: string): [number, number, number] => {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return [year, month, day];
};

const epochDays = (year: number, month: number, day: number): number =>
  Date.UTC(year, month - 1, day) / DAY_MS;

const daysIn = (year: number, month: number): number =>
  epochDays(year, month + 1, 1) - epochDays(year, month, 1);

/** 9 -> "09". */
export const twoDigits = (n: number): string => String(n).padStart(2, "0");

const iso = (year: number, month: number, day: number): string =>
  `${String(year).padStart(4, "0")}-${twoDigits(month)}-${twoDigits(day)}`;

const isoOfEpochDays = (days: number): string => {
  const utc = new Date(days * DAY_MS);
  return iso(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
};

/** Weekday of an ISO date, Monday = 0 (1970-01-01 was a Thursday). */
export const weekdayOf = (date: string): number => (epochDays(...parts(date)) + 3) % 7;

/** The ISO form of a date, or null when the month has no such day (1-12, 1-31 given). */
export const isoDate = (year: number, month: number, day: number): string | null =>
  day <= daysIn(year, month) ? iso(year, month, day) : null;

/** The day RECENT_DAYS (30) days before today, where the window for a recent date starts. */
export const recentStart = (today: string): string =>
  isoOfEpochDays(epochDays(...parts(today)) - RECENT_DAYS);

const occursIn = (year: number, month: number, day: number, today: string): boolean =>
  day <= daysIn(year, month) && iso(year, month, day) >= today;

/** The first date on or after today on this month and day; null when no such date exists. */
export const nextOccurrence = (month: number, day: number, today: string): string | null => {
  const first = parts(today)[0];
  const years = Array.from({ length: LOOKAHEAD_YEARS }, (_, i) => first + i);
  const found = years.find((year) => occursIn(year, month, day, today));
  return found === undefined ? null : iso(found, month, day);
};
