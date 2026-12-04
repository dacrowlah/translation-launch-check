const DAY_MS = 86_400_000;

/** A day of the calendar: month 1-12, day 1-31. */
export interface Day {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

const parts = (date: string): [number, number, number] => {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return [year, month, day];
};

/** Days since 1970-01-01; a day the month lacks runs on into the next (Feb 29 -> Mar 1). */
const epochDays = (year: number, month: number, day: number): number =>
  Date.UTC(year, month - 1, day) / DAY_MS;

const daysIn = (year: number, month: number): number =>
  epochDays(year, month + 1, 1) - epochDays(year, month, 1);

/** 9 -> "09". */
export const twoDigits = (n: number): string => String(n).padStart(2, "0");

const iso = (year: number, month: number, day: number): string =>
  `${String(year).padStart(4, "0")}-${twoDigits(month)}-${twoDigits(day)}`;

/** Weekday of an ISO date, Monday = 0 (1970-01-01 was a Thursday). */
export const weekdayOf = (date: string): number => (epochDays(...parts(date)) + 3) % 7;

/** The ISO form of a date, or null when the month has no such day (1-12, 1-31 given). */
export const isoDate = (year: number, month: number, day: number): string | null =>
  day <= daysIn(year, month) ? iso(year, month, day) : null;

/** The year of an ISO date. */
export const yearOfIso = (date: string): number => parts(date)[0];

const epochDaysOf = ({ year, month, day }: Day): number => epochDays(year, month, day);

/** The year (the anchor's or one either side) putting month/day nearest the anchor; ties later. */
export const nearestYear = (month: number, day: number, anchor: Day): number => {
  const gap = (year: number): number => Math.abs(epochDays(year, month, day) - epochDaysOf(anchor));
  return [anchor.year + 1, anchor.year, anchor.year - 1].reduce((a, b) =>
    gap(b) < gap(a) ? b : a,
  );
};

/** Days from the day to today: 0 on today, negative for a day still to come. */
export const daysAgo = (day: Day, today: string): number =>
  epochDays(...parts(today)) - epochDaysOf(day);
