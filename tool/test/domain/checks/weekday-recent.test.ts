import { describe, expect, it } from "vitest";
import { checkDates } from "../../../src/domain/checks/dates.js";
import { aPair, ctx } from "../../support/builders.js";

const RUN_DATE = "2026-12-04";
const onRunDate = (today: string) => ({ ...ctx(), today });
const findings = (master: string, target: string, today = RUN_DATE) =>
  checkDates(aPair(master, target), onRunDate(today)).weekday_date_match?.findings ?? [];

describe("weekday_date_match for a date that just passed", () => {
  it("accepts_the_weekday_of_a_date_that_passed_within_30_days", () => {
    expect(findings("Free returns until Sunday, Nov 29.", "bis Sonntag, 29. November")).toEqual([]);
  });
  it("still_accepts_the_weekday_of_the_next_occurrence", () => {
    expect(findings("Sunday, Nov 29", "Montag, 29. November")).toHaveLength(0);
  });
  it("flags_a_weekday_that_fits_neither_occurrence", () => {
    const [finding] = findings("Sunday, Nov 29", "Dienstag, 29. November");
    expect(JSON.stringify(finding)).toContain("11/29 Mon");
  });
  it("flags_a_date_that_passed_more_than_30_days_ago_against_next_year", () => {
    expect(findings("Sunday, Nov 1", "Sonntag, 1. November")).toHaveLength(1);
  });
});
