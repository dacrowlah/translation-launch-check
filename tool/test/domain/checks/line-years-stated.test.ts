import { describe, expect, it } from "vitest";
import { weekdayRows } from "../../support/rows.js";

// Weekdays used below: 2026-11-01 Sun, 2026-11-29 Sun, 2026-12-28 Mon; 2027-01-10 Sun,
// 2027-11-29 Mon, 2027-12-06 Mon; 2028-02-29 Tue, 2027-12-28 Tue.

describe("weekday_date_match on a line with a stated year", () => {
  it("reads_a_yearless_date_in_the_year_of_a_later_date_on_the_line", () => {
    const target = "Freitag, 27. November - Sonntag, 6. Dezember 2026";
    expect(weekdayRows("Nov 27 - Dec 6, 2026", target)).toEqual([]);
  });
  // Nearest 2027-12-06: Nov 27 2027, a Saturday.
  it("flags_a_yearless_date_wrong_for_the_stated_year", () => {
    const target = "Freitag, 27. November - Montag, 6. Dezember 2027";
    expect(weekdayRows("Nov 27 - Dec 6, 2027", target)).toEqual([["11/27 Sat", "11/27 Fri"]]);
  });
  it.each([
    ["2026", []],
    ["2027", [["11/29 Mon", "11/29 Sun"]]],
  ])("takes_the_year_from_a_date_without_a_weekday %s", (year, expected) => {
    const master = `Sunday, Nov 29. Valid until Dec 31, ${year}.`;
    const target = `Sonntag, 29. November. Gueltig bis 31. Dezember ${year}.`;
    expect(weekdayRows(master, target)).toEqual(expected);
  });
  // Nearest 2026-12-01: Nov 29 2026, a Sunday. Nearest 2028-01-31 it would be 2027, a Monday.
  it("anchors_on_the_first_stated_year_of_the_translation", () => {
    const target = "Sonntag, 29. November, vom 1. Dezember 2026 bis 31. Januar 2028";
    expect(weekdayRows("Nov 29, Dec 1, 2026 - Jan 31, 2028", target)).toEqual([]);
  });
  // Dec 28 2026 is a Monday (2027: a Tuesday), the line's nearest Dec 28 to Jan 10, 2027.
  it.each([
    ["Montag, 28. Dezember - Sonntag, 10. Januar 2027", []],
    ["Dienstag, 28. Dezember - Sonntag, 10. Januar 2027", [["12/28 Mon", "12/28 Tue"]]],
  ])("reads_a_range_across_new_year_around_its_stated_year %s", (target, expected) => {
    expect(weekdayRows("Dec 28 - Jan 10, 2027", target)).toEqual(expected);
  });
  it.each([
    ["Sunday, Nov 29, 2027", "Sonntag, 29. November 2027", [["11/29 Mon", "11/29 Sun"]]],
    ["Sunday, Nov 1, 2026", "Sonntag, 1. November 2026", []],
    [
      "Sunday, Nov 29, 2026 and Monday, Nov 29, 2027",
      "Sonntag, 29. November 2026 und Montag, 29. November 2027",
      [],
    ],
  ])("checks_a_date_with_a_year_against_that_year %s", (master, target, expected) => {
    expect(weekdayRows(master, target)).toEqual(expected);
  });
});

describe("weekday_date_match takes the master's year when the translation states none", () => {
  // Nov 29 2027 Mon; Nov 1 2026 Sun (33 days ago, so flagged without the master's year).
  it.each([
    ["Nov 29, 2027", "Sonntag, 29. November", [["11/29 Mon", "11/29 Sun"]]],
    ["Nov 1, 2026", "Sonntag, 1. November", []],
  ])("reads_the_translation_in_the_master_year %s", (master, target, expected) => {
    expect(weekdayRows(master, target)).toEqual(expected);
  });
  // Nearest the translation's 2026-12-31: Nov 29 2026, a Sunday (2027 would be a Monday).
  it("prefers_the_translation_year_to_the_master_year", () => {
    const master = "Sunday, Nov 29. Valid until Dec 31, 2027.";
    const target = "Sonntag, 29. November. Gueltig bis 31. Dezember 2026.";
    expect(weekdayRows(master, target)).toEqual([]);
  });
});

describe("weekday_date_match checks February 29 in a leap reading", () => {
  // Run 2027-12-04: the coming period is 2028, whose Feb 29 is a Tuesday.
  it.each([
    ["Montag, 29. Februar", [["2/29 Tue", "2/29 Mon"]]],
    ["Dienstag, 29. Februar", []],
  ])("reads_feb_29_in_the_leap_year %s", (target, expected) => {
    expect(weekdayRows("Feb 29", target, "de-DE", "2027-12-04")).toEqual(expected);
  });
});

describe("weekday_date_match skips February 29 in a year without one", () => {
  const master = "Thursday, Dec 31 - Monday, Feb 29";
  const target = "Donnerstag, 31. Dezember - Montag, 29. Februar";
  // Run 2027-03-20: the previous period (2026-27) matches on Dec 31 and has no Feb 29 to check.
  it("known_limitation_passes_a_line_when_the_previous_period_has_no_feb_29", () => {
    expect(weekdayRows(master, target, "de-DE", "2027-03-20")).toEqual([]);
  });
  // Run 2027-04-20: the previous period ended over 30 days ago; the coming one (2027-28) is read.
  it("flags_the_coming_period_once_the_previous_one_is_over_30_days_old", () => {
    expect(weekdayRows(master, target, "de-DE", "2027-04-20")).toEqual([
      ["12/31 Fri", "12/31 Thu"],
      ["2/29 Tue", "2/29 Mon"],
    ]);
  });
});
