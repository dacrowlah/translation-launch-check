import { describe, expect, it } from "vitest";
import { checkLocalization } from "../../src/application/check-localization.js";
import type { LocalizationReport } from "../../src/domain/types.js";
import { EldLanguageDetector } from "../../src/infrastructure/eld-detector.js";
import { FAKE_NOW, FakeClock } from "../support/clock.js";
import {
  CHECKED,
  ERRORS_FILE_FINDINGS,
  SEEDED_FINDINGS,
  SEEDED_LOCALES,
  UK_CH_FINDINGS,
  UK_CH_FIXES,
} from "../support/demo-expectations.js";
import { asAnswers, demo, fixes, lineOf, outcome, ruleAnswers } from "../support/demo-harness.js";
import { testRules } from "../support/rules.js";

// Through the real use case: the real rules, the real language detector and the fake clock.
const detector = new EldLanguageDetector();

const run = (stem: string, runDate: string): LocalizationReport =>
  checkLocalization(demo(stem), { rules: testRules(), clock: new FakeClock(runDate), detector });

// A later run date, chosen so every yearless date resolves to a different year than at FAKE_NOW
// (2026-11-12): its weekday changes, so a yearless weekday date in the copy shows up as a diff.
const LATER_RUN_DATE = "2028-03-01";

const atEachRunDate = it.each([FAKE_NOW, LATER_RUN_DATE]);

describe("demo files through the real tool", () => {
  atEachRunDate("the_clean_file_has_no_finding_in_any_locale_on_%s", (date) => {
    expect(outcome(run("black-friday-clean", date))).toEqual([CHECKED, []]);
  });

  atEachRunDate("the_errors_file_gives_exactly_the_planted_rule_errors_on_%s", (date) => {
    expect(outcome(run("black-friday-launch", date))).toEqual([CHECKED, ERRORS_FILE_FINDINGS]);
  });

  atEachRunDate("the_japanese_headline_fits_at_28_of_30_double_width_characters_on_%s", (date) => {
    expect(lineOf(run("black-friday-launch", date), "ja-JP", "L3")).toEqual({
      id: "L3",
      length: { value: 28, limit: 30, unit: "ads_chars" },
      findings: [],
      spelling_fix: null,
    });
  });

  atEachRunDate("the_uk_ch_file_gives_spelling_and_currency_warnings_only_on_%s", (date) => {
    expect(outcome(run("black-friday-uk-ch", date))).toEqual([
      ["en-US checked", "en-GB checked", "de-CH checked"],
      UK_CH_FINDINGS,
    ]);
  });

  atEachRunDate("the_uk_ch_file_has_a_code_made_fix_for_each_misspelt_line_on_%s", (date) => {
    expect(fixes(run("black-friday-uk-ch", date))).toEqual(UK_CH_FIXES);
  });

  atEachRunDate("the_encoding_demo_campaign_has_no_finding_in_any_locale_on_%s", (date) => {
    expect(outcome(run("1-campaign-utf8", date))).toEqual([CHECKED, []]);
  });

  atEachRunDate(
    "the_seeded_rule_errors_are_all_caught_and_nothing_else_is_flagged_on_%s",
    (date) => {
      expect(outcome(run("seeded-errors", date))).toEqual([
        ["en-US checked", ...SEEDED_LOCALES.map((locale) => `${locale} checked`)],
        SEEDED_FINDINGS,
      ]);
    },
  );

  it("the_seeded_findings_are_exactly_the_answer_keys_rule_entries", () => {
    expect(asAnswers(SEEDED_FINDINGS)).toEqual(ruleAnswers());
  });
});
