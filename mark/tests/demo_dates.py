"""Finds a weekday written next to a date that has no year, in demo CSV copy.

The word lists and date forms come from the tool's own market rules (the `calendar` section
of tool/config/rules.json), so the guard reads dates the way the tool does."""

import csv
import io
import json
import re
from pathlib import Path

from _csv_package import DELIMITERS, strip_bom

CALENDAR = json.loads(
    (Path(__file__).parents[2] / "tool" / "config" / "rules.json").read_text(encoding="utf-8")
)["calendar"]

YEAR = r"(?P<year>(?:19|20)\d{2})"
DAY = r"(?<!\d)\d{1,2}(?!\d)"
# Numeric dates (29.11. and 11/29 or 29/11), which the market rules do not list as forms.
NUMERIC_FORMS = [rf"{DAY}\.\d{{1,2}}\.?(?:{YEAR})?", rf"{DAY}/\d{{1,2}}(?:/{YEAR})?"]
ARTICLES = "|".join(a for words in CALENDAR["articles"].values() for a in words)
# A weekday and its date are at most this far apart: ", " or " the " or ". ".
GAP = rf"[\s,.]{{1,3}}(?:(?:{ARTICLES})\s+)?"


def alternation(entries):
    """The names of the calendar entries ({"full": [...], "short": [...]}) as one regex."""
    names = {name for entry in entries for key in ("full", "short") for name in entry[key]}
    return "|".join(re.escape(name) for name in sorted(names, key=len, reverse=True))


def weekday_pattern(entries):
    return rf"\b(?:{alternation(entries)})\b\.?"


def date_forms(lang):
    """The market rules' date forms of a language, with the placeholders filled in."""
    ordinals = "|".join(CALENDAR["ordinals"].get(lang, [])) or "(?!)"
    fill = {
        "{month}": rf"\b(?:{alternation(CALENDAR['months'][lang])})\b" if lang != "ja" else "",
        "{ordinal}": rf"(?:{ordinals})?",
        "{year}": YEAR,
        "{day}": DAY,
        "{month_number}": r"\d{1,2}",
    }
    forms = []
    for form in CALENDAR["date_forms"][lang]:
        for placeholder, value in fill.items():
            form = form.replace(placeholder, value)
        forms.append(form)
    return forms


def japanese_patterns():
    names = alternation(CALENDAR["weekdays"]["ja"])
    after = "|".join(f.replace("{name}", f"(?:{names})") for f in CALENDAR["weekday_after"]["ja"])
    return [rf"{form}\s*(?:{after})" for form in date_forms("ja") + NUMERIC_FORMS]


def weekday_date_patterns():
    """Every pattern that matches a weekday with its date, the date's year in group `year`."""
    every_weekday = [e for lang in CALENDAR["weekdays"] for e in CALENDAR["weekdays"][lang]]
    patterns = [weekday_pattern(every_weekday) + GAP + form for form in NUMERIC_FORMS]
    for lang in ("en", "de", "fr"):
        weekday = weekday_pattern(CALENDAR["weekdays"][lang])
        patterns += [weekday + GAP + form for form in date_forms(lang)]
    return [re.compile(p, re.IGNORECASE) for p in patterns + japanese_patterns()]


PATTERNS = weekday_date_patterns()


def yearless_weekday_dates(cell):
    """The weekday dates of one cell that carry no year of their own."""
    return [
        found.group()
        for pattern in PATTERNS
        for found in pattern.finditer(cell)
        if found.group("year") is None
    ]


def demo_text(raw):
    """A demo file's text as the workflow reads it: UTF-8 (BOM stripped), else the
    Windows-1252 text Mark's chat converts an attachment to. The sender refuses such a file
    and chat refuses the lossy ones; they are scanned anyway, undecodable bytes replaced."""
    try:
        return strip_bom(raw.decode("utf-8"))
    except UnicodeDecodeError:
        return raw.decode("cp1252", errors="replace")


def yearless_cells(text):
    """The (line id, column) of each cell of a CSV that has a yearless weekday date."""
    delimiter = max(DELIMITERS, key=text.split("\n", 1)[0].count)  # as the parser sniffs
    rows = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    return [
        (row[0], rows[0][i])
        for row in rows[1:]
        for i, cell in enumerate(row)
        if yearless_weekday_dates(cell)
    ]
