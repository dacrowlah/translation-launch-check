import { daysAgo, nearestYear, yearOfIso, type Day } from "../tokens/calendar.js";
import type { DateToken } from "../tokens/dates.js";
import type { Tokens } from "../tokens/tokenize.js";

/** How many days after its latest date a line without a year may still mean that period. */
const RECENT_DAYS = 30;

/** The year a date of the line is read in. */
export type YearOf = (date: DateToken) => number;

const hasYear = (date: DateToken): date is DateToken & Day => date.year !== null;

/** A date's stated year, else the year that puts it nearest the anchor. */
const nearTo =
  (anchor: Day): YearOf =>
  (date) =>
    date.year ?? nearestYear(date.month, date.day, anchor);

const anchorIn = (first: DateToken, year: number): Day => ({ ...first, year });

/** Days since the line's latest date when its dates are read around the anchor. */
const endedAgo = (dates: readonly DateToken[], anchor: Day, today: string): number => {
  const yearOf = nearTo(anchor);
  return Math.min(...dates.map((d) => daysAgo({ ...d, year: yearOf(d) }, today)));
};

/** The first year whose reading of the line ends on or after today. */
const currentYear = (dates: readonly DateToken[], first: DateToken, today: string): number => {
  const year = yearOfIso(today);
  const ends = (y: number): boolean => endedAgo(dates, anchorIn(first, y), today) <= 0;
  return [year - 1, year].find(ends) ?? year + 1;
};

/** The current or coming period, then the one before it if that ended RECENT_DAYS ago or less. */
const unstated = (dates: readonly DateToken[], first: DateToken, today: string): YearOf[] => {
  const now = currentYear(dates, first, today);
  const recent = anchorIn(first, now - 1);
  const ended = endedAgo(dates, recent, today) <= RECENT_DAYS;
  return [nearTo(anchorIn(first, now)), ...(ended ? [nearTo(recent)] : [])];
};

/**
 * The calendars a line's dates may be read in, the primary first: one period, every date
 * nearest one anchor. A year stated in the translation, else in the master, fixes the anchor;
 * without one the anchor is the translation's first date, in the year that makes the line
 * current or coming, or the year before when that period ended RECENT_DAYS ago or less.
 */
export const readings = (master: Tokens, target: Tokens, today: string): YearOf[] => {
  const anchor = target.dates.find(hasYear) ?? master.dates.find(hasYear);
  if (anchor !== undefined) return [nearTo(anchor)];
  const [first] = target.dates;
  return first === undefined ? [] : unstated(target.dates, first, today);
};
