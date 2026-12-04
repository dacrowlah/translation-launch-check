import { readFileSync } from "node:fs";
import type {
  Finding,
  LineReport,
  LocaleReport,
  LocalizationPackage,
  LocalizationReport,
} from "../../src/domain/types.js";

/**
 * The demo files the owner runs live, through the real use case: the real rules, the real
 * language detector and the fake clock. The packages are the CSVs as the workflow parses
 * them (`python scripts/write_demo_fixtures.py`; mark/tests pins them as current).
 */
const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as T;

export const demo = (stem: string): LocalizationPackage =>
  readJson(`../fixtures/demo/${stem}.package.json`);

export type Row = [string, string, string, string, string, string | null, string | null];

type Cells = [string, string, string, string | null, string | null];

const cellsOf = (f: Finding): Cells => [f.check, f.severity, f.confidence, f.expected, f.found];

const rowOf = (locale: string, line: string, f: Finding): Row => [locale, line, ...cellsOf(f)];

const localeRows = ({ locale, column_findings, lines }: LocaleReport): Row[] => [
  ...column_findings.map((f) => rowOf(locale, "column", f)),
  ...lines.flatMap((line) => line.findings.map((f) => rowOf(locale, line.id, f))),
];

/** Every finding, the master first, as [locale, line id or "column", check, severity,
 * confidence, expected, found]. */
const findingRows = (report: LocalizationReport): Row[] =>
  [report.master, ...report.locales].flatMap(localeRows);

/** Each locale's status, the master first. */
const statuses = (report: LocalizationReport): string[] =>
  [report.master, ...report.locales].map((locale) => `${locale.locale} ${locale.status}`);

export const lineOf = (
  report: LocalizationReport,
  locale: string,
  id: string,
): LineReport | undefined =>
  report.locales.find((l) => l.locale === locale)?.lines.find((line) => line.id === id);

export type Fix = [locale: string, line: string, fixed: string];

/** Every code-made spelling fix, as [locale, line id, the corrected line]. */
export const fixes = (report: LocalizationReport): Fix[] =>
  report.locales.flatMap(({ locale, lines }) =>
    lines.flatMap(({ id, spelling_fix }): Fix[] =>
      spelling_fix ? [[locale, id, spelling_fix]] : [],
    ),
  );

export interface Answer {
  readonly locale: string;
  readonly line_id: string;
  readonly check: string;
}

/** The seeded set's answer key, less the reviewer's entries (check "claim"). */
export const ruleAnswers = (): Answer[] =>
  readJson<Answer[]>("../../../demo/seeded-errors.answers.json").filter(
    (answer) => answer.check !== "claim",
  );

export const asAnswers = (rows: readonly Row[]): Answer[] =>
  rows.map(([locale, line_id, check]) => ({ locale, line_id, check }));

/** Each locale's status and every finding: a skipped locale would show no findings either. */
export const outcome = (report: LocalizationReport): [string[], Row[]] => [
  statuses(report),
  findingRows(report),
];
