import { checkDates } from "../../src/domain/checks/dates.js";
import { aPair, ctx } from "./builders.js";
import { rows } from "./rows.js";

/** The run date of the weekday_date_match tests. */
export const RUN_DATE = "2026-12-04";

/** The weekday_date_match rows of a master and a target line, as of a run date. */
export const weekdayRows = (master: string, target: string, locale = "de-DE", today = RUN_DATE) =>
  rows(checkDates(aPair(master, target, locale), { ...ctx(locale), today }).weekday_date_match);
