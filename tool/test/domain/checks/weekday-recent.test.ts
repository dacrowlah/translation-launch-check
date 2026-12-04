import { describe, expect, it } from "vitest";
import { checkDates } from "../../../src/domain/checks/dates.js";
import { aPair, ctx } from "../../support/builders.js";
import { rows } from "../../support/rows.js";

// Weekdays used below: 2026-11-01 Sun, 2026-11-15 Sun, 2026-11-27 Fri, 2026-11-29 Sun,
// 2026-12-01 Tue, 2026-12-06 Sun, 2026-12-28 Mon; 2027-01-10 Sun, 2027-10-15 Fri,
// 2027-11-01 Mon, 2027-11-15 Mon, 2027-11-20 Sat, 2027-11-28 Sun, 2027-11-29 Mon,
// 2027-11-30 Tue, 2027-12-06 Mon, 2027-12-20 Mon.
const RUN_DATE = "2026-12-04";
const weekdayRows = (master: string, target: string, locale = "de-DE", today = RUN_DATE) =>
  rows(checkDates(aPair(master, target, locale), { ...ctx(locale), today }).weekday_date_match);

describe("weekday_date_match reads a yearless line as its current or a recent period", () => {
  it("accepts_a_date_whose_period_ended_5_days_ago", () => {
    expect(weekdayRows("Free returns until Sunday, Nov 29.", "bis Sonntag, 29. November")).toEqual(
      [],
    );
  });
  it("accepts_the_weekday_of_the_coming_period", () => {
    expect(weekdayRows("Sunday, Nov 29", "Montag, 29. November")).toEqual([]);
  });
  it("flags_a_weekday_that_fits_neither_period_with_the_coming_one", () => {
    expect(weekdayRows("Sunday, Nov 29", "Dienstag, 29. November")).toEqual([
      ["11/29 Mon", "11/29 Tue"],
    ]);
  });
  // 2026-11-04 is 30 days before the run date, 2026-11-03 31 and 2026-11-01 33.
  it.each([
    ["Wednesday, Nov 4", "Mittwoch, 4. November", []],
    ["Tuesday, Nov 3", "Dienstag, 3. November", [["11/3 Wed", "11/3 Tue"]]],
    ["Sunday, Nov 1", "Sonntag, 1. November", [["11/1 Mon", "11/1 Sun"]]],
  ])("reaches_back_exactly_30_days %s", (master, target, expected) => {
    expect(weekdayRows(master, target)).toEqual(expected);
  });
  it("accepts_a_range_that_ends_after_the_run_date_in_this_year", () => {
    const target = "Freitag, 27. November - Sonntag, 6. Dezember";
    expect(weekdayRows("Nov 27 - Dec 6", target)).toEqual([]);
  });
  it("accepts_a_range_that_ended_3_days_ago", () => {
    const target = "Sonntag, 29. November - Dienstag, 1. Dezember";
    expect(weekdayRows("Nov 29 - Dec 1", target)).toEqual([]);
  });
  // A period ending on the run date is current: Dec 4 2026 is a Friday (Dec 4 2027 a Saturday).
  it("reads_a_date_on_the_run_date_in_this_year", () => {
    expect(weekdayRows("Dec 4", "Samstag, 4. Dezember")).toEqual([["12/4 Fri", "12/4 Sat"]]);
  });
  // 2026 is current (ends Dec 6): Nov 29 Sun. 2025 ended a year ago.
  it("flags_a_current_range_against_this_year_when_no_year_fits", () => {
    const target = "Montag, 29. November - Sonntag, 6. Dezember";
    expect(weekdayRows("Nov 29 - Dec 6", target)).toEqual([["11/29 Sun", "11/29 Mon"]]);
  });
  // Dec 28 2026 Mon, Jan 10 2027 Sun; on 2027-01-05 the period has not ended, and the
  // period before it (Dec 28 2025 - Jan 10 2026) ended a year ago.
  it.each([
    ["Montag, 28. Dezember - Sonntag, 10. Januar", RUN_DATE, []],
    ["Sonntag, 10. Januar - Montag, 28. Dezember", RUN_DATE, []],
    ["Montag, 28. Dezember - Sonntag, 10. Januar", "2027-01-05", []],
    ["Montag, 28. Dezember - Samstag, 10. Januar", RUN_DATE, [["1/10 Sun", "1/10 Sat"]]],
    ["Montag, 28. Dezember - Samstag, 10. Januar", "2027-01-05", [["1/10 Sun", "1/10 Sat"]]],
  ])("reads_a_range_across_new_year_as_one_period %s %s", (target, today, expected) => {
    expect(weekdayRows("Dec 28 - Jan 10", target, "de-DE", today)).toEqual(expected);
  });
});

describe("weekday_date_match reads every date of a line in one period", () => {
  // Current period 2027: Nov 1 Mon, Nov 29 Mon. The one that ended 5 days ago, 2026: Nov 1 Sun.
  it("flags_a_range_right_in_no_year_though_each_date_fits_some_year", () => {
    const target = "Montag, 1. November - Sonntag, 29. November";
    expect(weekdayRows("Nov 1 - Nov 29", target)).toEqual([["11/29 Mon", "11/29 Sun"]]);
  });
  // 2026, ended 5 days ago: Nov 1 Sun, Nov 29 Sun.
  it("accepts_a_range_right_for_a_period_that_ended_5_days_ago", () => {
    const target = "Sonntag, 1. November - Sonntag, 29. November";
    expect(weekdayRows("Nov 1 - Nov 29", target)).toEqual([]);
  });
  // 2027: Oct 15 Fri, Nov 15 Mon. 2026, ended 19 days ago: Oct 15 Thu.
  it("flags_a_cross_month_range_right_in_no_year", () => {
    const target = "Freitag, 15. Oktober - Sonntag, 15. November";
    expect(weekdayRows("Oct 15 - Nov 15", target)).toEqual([["11/15 Mon", "11/15 Sun"]]);
  });
  // Run 2027-01-05. 2027: Nov 20 Sat, Dec 20 Mon. 2026, ended 16 days ago: Nov 20 Fri.
  it("flags_a_range_that_ended_16_days_ago_right_in_no_year", () => {
    const target = "Samstag, 20. November - Sonntag, 20. Dezember";
    const found = weekdayRows("Nov 20 - Dec 20", target, "de-DE", "2027-01-05");
    expect(found).toEqual([["12/20 Mon", "12/20 Sun"]]);
  });
  // 2027 gives two rows (Nov 1 Mon, Nov 29 Mon); 2026 gives one (Nov 1 Sun): 2027 is shown.
  it("lists_every_row_of_the_primary_reading_when_no_reading_fits", () => {
    const target = "Samstag, 1. November - Sonntag, 29. November";
    expect(weekdayRows("Nov 1 - Nov 29", target)).toEqual([
      ["11/1 Mon", "11/1 Sat"],
      ["11/29 Mon", "11/29 Sun"],
    ]);
  });
  // Anchored on Jan 1 (no weekday), Sep 1 is read in the year before May 1: 2027-05-01 Sat,
  // 2026-09-01 Tue. Anchored on May 1, Sep 1 would be 2027-09-01, a Wednesday.
  it("anchors_on_the_first_date_even_without_a_weekday", () => {
    const target = "1. Januar, Samstag, 1. Mai und Mittwoch, 1. September";
    expect(weekdayRows("Jan 1, May 1 and Sep 1", target)).toEqual([["9/1 Tue", "9/1 Wed"]]);
  });
  // 2027: Nov 29 Mon, Nov 30 Tue. 2026: Nov 29 Sun, Nov 30 Mon.
  it("flags_two_dates_whose_weekdays_fit_different_years", () => {
    const target = "Sonntag, 29. November und Dienstag, 30. November";
    expect(weekdayRows("Nov 29 and Nov 30", target)).toEqual([["11/29 Mon", "11/29 Sun"]]);
  });
  it("flags_a_japanese_range_whose_weekdays_fit_different_years", () => {
    const target = "11\u670829\u65e5\uff08\u65e5\uff09\uff5e30\u65e5\uff08\u706b\uff09";
    expect(weekdayRows("Nov 29 - Nov 30", target, "ja-JP")).toEqual([["11/29 Mon", "11/29 Sun"]]);
  });
  // 2027: Nov 28 Sun, Dec 1 Wed. 2026: Nov 28 Sat, Dec 1 Tue.
  it("flags_a_british_range_whose_weekdays_fit_different_years", () => {
    const target = "Saturday 28 November - Wednesday 1 December";
    expect(weekdayRows("Nov 28 - Dec 1", target, "en-GB")).toEqual([["11/28 Sun", "11/28 Sat"]]);
  });
});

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
