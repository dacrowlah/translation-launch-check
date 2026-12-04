import type { CheckResult } from "../types.js";
import { isoDate, nextOccurrence, recentStart, weekdayOf } from "../tokens/calendar.js";
import type { DateToken } from "../tokens/dates.js";
import type { Tokens } from "../tokens/tokenize.js";
import {
  diffRows,
  resultOf,
  type LocaleContext,
  type MultiCheck,
  type Row,
  type Spec,
} from "./compare.js";

export const DATES_DETAIL = "A date or weekday differs from the master.";
export const WEEKDAY_DETAIL = "The weekday doesn't match the date.";

const DATES: Spec = { check: "dates", detail: DATES_DETAIL };
const WEEKDAY: Spec = { check: "weekday_date_match", detail: WEEKDAY_DETAIL };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const name = (weekday: number): string => DAYS[weekday] ?? "";
const keyOf = (date: DateToken): string => `${date.month}/${date.day}`;
const label = (date: DateToken, weekday = date.weekday): string =>
  `${keyOf(date)}${weekday === null ? "" : ` ${name(weekday)}`}`;

const labels = (tokens: Tokens): string[] => [
  ...tokens.dates.map((d) => label(d)),
  ...tokens.weekdays.map(name),
];

/** A date with a year is that day; one without is its first occurrence on or after start. */
const isoDateOf = (date: DateToken, start: string): string | null =>
  date.year === null
    ? nextOccurrence(date.month, date.day, start)
    : isoDate(date.year, date.month, date.day);

/** The weekday the date falls on; the written one when the date does not exist. */
const realWeekday = (date: DateToken, start: string): number | null => {
  const day = isoDateOf(date, start);
  return day === null ? date.weekday : weekdayOf(day);
};

const mismatch = (date: DateToken, start: string): Row[] => {
  const real = realWeekday(date, start);
  return real === date.weekday ? [] : [[label(date, real), label(date)]];
};

const mismatches = (dates: readonly DateToken[], start: string): Row[] =>
  dates.flatMap((date) => mismatch(date, start));

const hasYear = (tokens: Tokens): boolean => tokens.dates.some((d) => d.year !== null);

/**
 * One year-long window holds every yearless date of the line. The rows are those of the year
 * from the run date; they are dropped when no date on the line has a year and every weekday
 * matches the year starting 30 days before the run date.
 */
const weekdayRows = (t: Tokens, today: string): Row[] => {
  const dated = t.dates.filter((d) => d.weekday !== null);
  const rows = mismatches(dated, today);
  const recent =
    rows.length > 0 && !hasYear(t) && mismatches(dated, recentStart(today)).length === 0;
  return recent ? [] : rows;
};

const hasWeekday = (tokens: Tokens): boolean => tokens.dates.some((d) => d.weekday !== null);

const days = (tokens: Tokens): string[] => [
  ...tokens.dates.flatMap((d) => (d.weekday === null ? [] : [name(d.weekday)])),
  ...tokens.weekdays.map(name),
];
const monthDays = (tokens: Tokens): string[] => tokens.dates.map(keyOf);

const differ = (a: readonly string[], b: readonly string[]): boolean => diffRows(a, b).length > 0;

/** The month/days the master writes only without a weekday. */
const bareKeys = (m: Tokens): Set<string> => {
  const named = new Set(m.dates.filter((d) => d.weekday !== null).map(keyOf));
  return new Set(m.dates.filter((d) => d.weekday === null && !named.has(keyOf(d))).map(keyOf));
};

/** The target's dates without a weekday that the master's same date does not name. */
const asMaster = (m: Tokens, t: Tokens): Tokens => {
  const bare = bareKeys(m);
  return { ...t, dates: t.dates.map((d) => (bare.has(keyOf(d)) ? { ...d, weekday: null } : d)) };
};

/**
 * Dates differ, or the master names weekdays and the translation's differ. A weekday only the
 * translation adds is for weekday_date_match alone, so an unchanged date is never a row:
 * without a weekday in the master the rows hold month and day only, and with one, a weekday
 * the translation adds to a date the master writes bare is left out.
 */
const rowsOf = (m: Tokens, t: Tokens): Row[] => {
  const [masterDays, target] = [days(m), asMaster(m, t)];
  if (masterDays.length === 0) return diffRows(monthDays(m), monthDays(t));
  const changed = differ(monthDays(m), monthDays(target)) || differ(masterDays, days(target));
  return changed ? diffRows(labels(m), labels(target)) : [];
};

const datesResult = (m: Tokens, t: Tokens, ctx: LocaleContext): CheckResult =>
  resultOf(ctx.rules, DATES, labels(m).length + labels(t).length > 0, rowsOf(m, t));

const weekdayResult = (m: Tokens, t: Tokens, ctx: LocaleContext): CheckResult =>
  resultOf(ctx.rules, WEEKDAY, hasWeekday(m) || hasWeekday(t), weekdayRows(t, ctx.today));

export const checkDates: MultiCheck = ({ master, target }, ctx) => ({
  dates: datesResult(master, target, ctx),
  weekday_date_match: weekdayResult(master, target, ctx),
});
