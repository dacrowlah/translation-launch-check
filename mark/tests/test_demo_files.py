"""The demo CSVs as the workflow reads them: the files shown live parse cleanly, the broken
one lists exactly its three problems, and the tool's demo fixtures match the CSVs."""

import csv
import io
import json
import re

import pytest
from send_package import DEMO
from write_demo_fixtures import FIXTURE_SOURCES, fixture_path, write_fixtures

from _config import RULES
from _csv_package import parse_csv

NOT_UTF8 = {
    "where": "file",
    "message": "The file isn't UTF-8 text.",
    "suggestion": "Save it as CSV UTF-8 and attach it again.",
}

BROKEN_FILE_PROBLEMS = [
    {
        "where": "header",
        "message": "Column jp isn't a supported locale.",
        "suggestion": "Did you mean ja-JP?",
    },
    {
        "where": "row 5",
        "message": "L4 has no fr-FR text.",
        "suggestion": "Fill in every cell, or delete the row.",
    },
    {
        "where": "row 7",
        "message": "The id L5 is used more than once.",
        "suggestion": "Give every row a unique id.",
    },
]


def parse(name):
    path = DEMO / name
    return parse_csv(path.read_bytes(), path.name, RULES)


def cells(package):
    """{(line id, locale): text} for every cell of a package."""
    return {
        (line["id"], code): text
        for line in package["lines"]
        for code, text in line["texts"].items()
    }


@pytest.mark.parametrize(
    "name",
    [
        "template.csv",
        "black-friday-clean.csv",
        "black-friday-launch.csv",
        "black-friday-uk-ch.csv",
        "seeded-errors.csv",
    ],
)
def test_the_demo_files_parse_without_problems(name):
    package, problems = parse(name)
    assert (package is not None, problems) == (True, [])


def test_the_broken_file_lists_exactly_its_three_problems():
    assert parse("black-friday-vendor-export.csv") == (None, BROKEN_FILE_PROBLEMS)


# Weekday words (en, de, fr full names; ja as it is written in the files, with \u escapes),
# month names and a day-of-month date; a year is four digits or ja \d{4}\u5e74.
WEEKDAY = re.compile(
    r"Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday"
    r"|Sonntag|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag"
    r"|dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi"
    r"|\u66dc\u65e5|\uff08[\u65e5\u6708\u706b\u6c34\u6728\u91d1\u571f]\uff09",
    re.IGNORECASE,
)
MONTH = (
    r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*"
    r"|Januar|Februar|M\u00e4rz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember"
    r"|janvier|f\u00e9vrier|mars|avril|mai|juin|juillet|ao\u00fbt|septembre|octobre|novembre"
    r"|d\u00e9cembre"
)
DAY_OF_MONTH = re.compile(
    rf"\b(?:{MONTH})\.?\s+\d{{1,2}}\b|\b\d{{1,2}}(?:er)?\.?\s+(?:{MONTH})\b|\d+\u6708\d+\u65e5",
    re.IGNORECASE,
)
YEAR = re.compile(r"\b(19|20)\d{2}\b|\d{4}\u5e74")


def yearless_weekday_dates(name):
    """The (line id, locale) of each cell of a demo file that names a weekday and a day of
    the month but no year."""
    text = (DEMO / name).read_text(encoding="utf-8")
    rows = list(csv.reader(io.StringIO(text)))
    header = rows[0]
    return [
        (row[0], header[i])
        for row in rows[1:]
        for i, cell in enumerate(row)
        if WEEKDAY.search(cell) and DAY_OF_MONTH.search(cell) and not YEAR.search(cell)
    ]


@pytest.mark.parametrize("name", sorted(path.name for path in DEMO.glob("*.csv")))
def test_a_weekday_date_in_the_demo_copy_states_its_year(name):
    assert yearless_weekday_dates(name) == []


def test_the_errors_file_differs_from_the_clean_one_only_in_the_planted_cells():
    clean = cells(parse("black-friday-clean.csv")[0])
    errors = cells(parse("black-friday-launch.csv")[0])
    changed = {key for key in clean if clean[key] != errors[key]}
    assert (set(errors) == set(clean), changed) == (
        True,
        {("L1", "de-DE"), ("L2", "de-DE"), ("L2", "fr-FR"), ("L5", "ja-JP")},
    )


def test_the_template_is_the_clean_files_header_and_first_rows():
    template, clean = parse("template.csv")[0], parse("black-friday-clean.csv")[0]
    assert template["lines"] == clean["lines"][:3]


@pytest.mark.parametrize(
    "name", ["2-campaign-excel-csv-utf8-bom.csv", "3-campaign-excel-german-semicolon-bom.csv"]
)
def test_the_encoding_files_saved_as_utf8_read_like_the_plain_one(name):
    plain, saved = parse("encodings/1-campaign-utf8.csv")[0], parse(f"encodings/{name}")[0]
    assert {**saved, "campaign": plain["campaign"]} == plain


@pytest.mark.parametrize(
    "name",
    [
        "4-campaign-excel-default-windows-1252.csv",
        "5-campaign-western-only-windows-1252.csv",
        "6-campaign-excel-japanese-shift-jis.csv",
    ],
)
def test_the_encoding_files_not_saved_as_utf8_are_refused(name):
    assert parse(f"encodings/{name}") == (None, [NOT_UTF8])


@pytest.mark.parametrize("name", FIXTURE_SOURCES)
def test_each_demo_fixture_is_the_current_csv(name):
    fixture = fixture_path(name).read_text(encoding="utf-8")
    assert json.loads(fixture) == parse(name)[0]


def test_write_fixtures_writes_each_fixture_source_as_parsed(tmp_path):
    write_fixtures(target=tmp_path)
    written = {
        path.name: json.loads(path.read_text(encoding="utf-8")) for path in tmp_path.iterdir()
    }
    assert written == {
        fixture_path(name, tmp_path).name: parse(name)[0] for name in FIXTURE_SOURCES
    }
