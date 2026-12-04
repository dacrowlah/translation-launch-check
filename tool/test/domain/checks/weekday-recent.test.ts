import { describe, expect, it } from "vitest";
import { checkDates } from "../../../src/domain/checks/dates.js";
import { aPair, ctx } from "../../support/builders.js";
import { rows } from "../../support/rows.js";

const RUN_DATE = "2026-12-04";
const weekdayRows = (master: string, target: string, locale = "de-DE") =>
  rows(
    checkDates(aPair(master, target, locale), { ...ctx(locale), today: RUN_DATE })
      .weekday_date_match,
  );

describe("weekday_date_match reads a line's yearless dates in one year-long window", () => {
  it("accepts_the_weekday_of_a_date_that_passed_within_30_days", () => {
    expect(weekdayRows("Free returns until Sunday, Nov 29.", "bis Sonntag, 29. November")).toEqual(
      [],
    );
  });
  it("accepts_the_weekday_of_the_next_occurrence", () => {
    expect(weekdayRows("Sunday, Nov 29", "Montag, 29. November")).toEqual([]);
  });
  it("flags_a_weekday_that_fits_neither_window_with_the_next_occurrence", () => {
    expect(weekdayRows("Sunday, Nov 29", "Dienstag, 29. November")).toEqual([
      ["11/29 Mon", "11/29 Tue"],
    ]);
  });
  it("flags_a_date_that_passed_more_than_30_days_ago_against_next_year", () => {
    expect(weekdayRows("Sunday, Nov 1", "Sonntag, 1. November")).toEqual([
      ["11/1 Mon", "11/1 Sun"],
    ]);
  });
  it.each([
    ["Wednesday, Nov 4", "Mittwoch, 4. November", []],
    ["Tuesday, Nov 3", "Dienstag, 3. November", [["11/3 Wed", "11/3 Tue"]]],
  ])("reaches_back_exactly_30_days %s", (master, target, expected) => {
    expect(weekdayRows(master, target)).toEqual(expected);
  });
  it("accepts_a_range_across_the_run_date_whose_weekdays_all_fit_the_recent_window", () => {
    const target = "Freitag, 27. November - Sonntag, 6. Dezember";
    expect(weekdayRows("Nov 27 - Dec 6", target)).toEqual([]);
  });
  it("accepts_two_passed_dates_whose_weekdays_both_fit_the_recent_window", () => {
    const target = "Sonntag, 29. November - Dienstag, 1. Dezember";
    expect(weekdayRows("Nov 29 - Dec 1", target)).toEqual([]);
  });
});

describe("weekday_date_match never mixes years on one line", () => {
  it("flags_two_dates_whose_weekdays_fit_different_years", () => {
    const target = "Sonntag, 29. November und Dienstag, 30. November";
    expect(weekdayRows("Nov 29 and Nov 30", target)).toEqual([["11/29 Mon", "11/29 Sun"]]);
  });
  it("flags_a_japanese_range_whose_weekdays_fit_different_years", () => {
    const target = "11\u670829\u65e5\uff08\u65e5\uff09\uff5e30\u65e5\uff08\u706b\uff09";
    expect(weekdayRows("Nov 29 - Nov 30", target, "ja-JP")).toEqual([["11/29 Mon", "11/29 Sun"]]);
  });
  it("flags_a_british_range_whose_weekdays_fit_different_years", () => {
    const target = "Saturday 28 November - Wednesday 1 December";
    expect(weekdayRows("Nov 28 - Dec 1", target, "en-GB")).toEqual([["11/28 Sun", "11/28 Sat"]]);
  });
});

describe("weekday_date_match on a line that states a year", () => {
  it("reads_no_recent_window_on_a_line_that_states_a_year", () => {
    const target = "Freitag, 27. November - Montag, 6. Dezember 2027";
    expect(weekdayRows("Nov 27 - Dec 6, 2027", target)).toEqual([["11/27 Sat", "11/27 Fri"]]);
  });
  it("checks_a_date_with_a_year_against_that_year", () => {
    expect(weekdayRows("Sunday, Nov 29, 2027", "Sonntag, 29. November 2027")).toEqual([
      ["11/29 Mon", "11/29 Sun"],
    ]);
  });
  it("accepts_a_date_whose_weekday_fits_its_stated_past_year", () => {
    expect(weekdayRows("Sunday, Nov 1, 2026", "Sonntag, 1. November 2026")).toEqual([]);
  });
});
