import type { Fix, Row } from "./demo-harness.js";

export const CHECKED = ["en-US checked", "de-DE checked", "fr-FR checked", "ja-JP checked"];

/** The planted errors a rule can see; the changed and added claims are Translation Review's. */
export const ERRORS_FILE_FINDINGS: Row[] = [
  ["de-DE", "L1", "numbers", "blocker", "certain", "30%", "20%"],
  ["de-DE", "L2", "dates", "blocker", "certain", "11/29 Sun", "11/30 Mon"],
  ["de-DE", "L2", "merge_tags", "blocker", "certain", "{{first_name}}", "{{vorname}}"],
  ["de-DE", "L2", "formality", "warning", "certain", "formal", "dir"],
  ["fr-FR", "L2", "url_params", "blocker", "certain", "utm_campaign=bf26", null],
  ["fr-FR", "L2", "glossary_forbidden", "blocker", "certain", null, "garanti"],
  ["ja-JP", "L5", "glossary_dnt", "warning", "certain", "TrailPro", null],
];

export const UK_CH_FINDINGS: Row[] = [
  [
    "en-GB",
    "L2",
    "locale_spelling",
    "warning",
    "certain",
    "favourite, colours",
    "favorite, colors",
  ],
  ["en-GB", "L5", "locale_spelling", "warning", "certain", "Organise", "Organize"],
  ["de-CH", "L2", "locale_spelling", "warning", "certain", "Gr\u00fcsse", "Gr\u00fc\u00dfe"],
  ["de-CH", "L4", "locale_spelling", "warning", "certain", "Bahnhofstrasse", "Bahnhofstra\u00dfe"],
  ["de-CH", "L5", "currency_code", "warning", "certain", "USD", "CHF"],
];

export const UK_CH_FIXES: Fix[] = [
  [
    "en-GB",
    "L2",
    "Hi {{first_name}}, find your favourite colours in our Black Friday sale. Free returns until Sunday 29 November 2026. Best wishes, the TrailPro team",
  ],
  ["en-GB", "L5", "Organise your winter gear: TrailPro jackets from $49.90."],
  [
    "de-CH",
    "L2",
    "Hallo {{first_name}}, finden Sie Ihre Lieblingsfarben in unserem Black Friday Sale. Kostenlose R\u00fccksendung bis Sonntag, 29. November 2026. Freundliche Gr\u00fcsse, Ihr TrailPro-Team",
  ],
  ["de-CH", "L4", "Besuchen Sie unseren neuen Laden an der Bahnhofstrasse in Z\u00fcrich."],
];

/** The seeded set's rule errors: the answer key's rule entries, each at its severity. */
export const SEEDED_FINDINGS: Row[] = [
  ["de-DE", "S4", "dates", "blocker", "certain", "11/30", "12/1"],
  ["de-DE", "S5", "glossary_forbidden", "blocker", "certain", null, "garantiert"],
  ["de-DE", "S8", "length_hard", "blocker", "certain", "30", "43"],
  ["fr-FR", "S1", "glossary_dnt", "warning", "certain", "Black Friday", null],
  ["fr-FR", "S2", "weekday_date_match", "warning", "certain", "11/26 Thu", "11/26 Fri"],
  ["fr-FR", "S6", "currency_amount", "blocker", "certain", "25.00 USD", "20.00 USD"],
  ["fr-FR", "S9", "untranslated", "warning", "certain", null, "Find your size"],
  ["ja-JP", "S3", "merge_tags", "blocker", "certain", "{{first_name}}", "{{\u540d\u524d}}"],
  ["ja-JP", "S4", "promo_codes", "blocker", "certain", "BF30", "BF20"],
  ["ja-JP", "S5", "trademark_symbols", "warning", "certain", "\u00ae", null],
  ["ja-JP", "S7", "time_zone", "warning", "certain", null, "11\u6642"],
  ["en-GB", "S1", "numbers", "blocker", "certain", "30%", "40%"],
  ["en-GB", "S9", "template_leftovers", "blocker", "certain", null, "Translated text:"],
  ["de-CH", "S3", "url_params", "blocker", "certain", "utm_source=email", null],
  ["de-CH", "S5", "markup", "blocker", "certain", "</b>", null],
  ["de-CH", "S6", "language_line", "warning", "certain", null, null],
  ["de-CH", "S10", "formality", "warning", "certain", "formal", "du"],
];

export const SEEDED_LOCALES = ["de-DE", "fr-FR", "ja-JP", "en-GB", "de-CH"];
