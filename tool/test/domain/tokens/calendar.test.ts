import { describe, expect, it } from "vitest";
import {
  daysAgo,
  isoDate,
  nearestYear,
  weekdayOf,
  yearOfIso,
} from "../../../src/domain/tokens/calendar.js";

describe("weekdayOf", () => {
  it.each([
    ["1970-01-01", 3],
    ["2026-11-02", 0],
    ["2026-11-08", 6],
    ["2026-11-29", 6],
    ["2024-02-29", 3],
  ])("numbers_weekdays_from_monday_zero %s", (iso, weekday) => {
    expect(weekdayOf(iso)).toBe(weekday);
  });
});

describe("isoDate", () => {
  it.each([
    [2028, 2, 29, "2028-02-29"],
    [2026, 2, 29, null],
    [2026, 11, 31, null],
    [2026, 1, 5, "2026-01-05"],
  ])("writes_a_real_date_in_iso_form_and_refuses_a_day_the_month_lacks_%#", (y, m, d, iso) => {
    expect(isoDate(y, m, d)).toBe(iso);
  });
});

describe("yearOfIso", () => {
  it("reads_the_year_of_an_iso_date", () => {
    expect(yearOfIso("2026-12-04")).toBe(2026);
  });
});

describe("nearestYear", () => {
  it.each([
    // [month, day, anchor, year]: the year of month/day nearest the anchor date
    [11, 1, { year: 2026, month: 11, day: 29 }, 2026],
    [1, 10, { year: 2026, month: 12, day: 28 }, 2027],
    [12, 28, { year: 2027, month: 1, day: 10 }, 2026],
    [6, 1, { year: 2026, month: 12, day: 2 }, 2027],
    [6, 1, { year: 2026, month: 11, day: 30 }, 2026],
    // 2027-03-02 and 2028-03-02 are both 183 days from 2027-09-01: the later wins
    [3, 2, { year: 2027, month: 9, day: 1 }, 2028],
  ])("takes_the_year_nearest_the_anchor_%#", (month, day, anchor, year) => {
    expect(nearestYear(month, day, anchor)).toBe(year);
  });
});

describe("daysAgo", () => {
  it.each([
    [{ year: 2026, month: 11, day: 29 }, "2026-12-04", 5],
    [{ year: 2026, month: 12, day: 4 }, "2026-12-04", 0],
    [{ year: 2026, month: 12, day: 6 }, "2026-12-04", -2],
    [{ year: 2026, month: 12, day: 28 }, "2027-01-05", 8],
    // a day the month lacks counts as the day after the month's last: Feb 29 2027 is Mar 1
    [{ year: 2027, month: 2, day: 29 }, "2027-03-01", 0],
  ])("counts_days_from_the_day_to_today_%#", (day, today, days) => {
    expect(daysAgo(day, today)).toBe(days);
  });
});
