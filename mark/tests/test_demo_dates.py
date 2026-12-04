"""The guard that no demo copy writes a weekday next to a date without its year, and the
guard's own probes."""

import pytest
from send_package import DEMO

from demo_dates import demo_text, yearless_cells, yearless_weekday_dates

YEARLESS = [
    "Sunday, Nov 29",
    "Sunday, Nov 29, 2026 through Sunday, Dec 6.",
    "Sunday, Nov 29. Gift cards from $2000.",
    "Sunday, Nov 29 (see example.com/2026/sale)",
    "Sun, Nov 29th",
    "Tues 29 Nov",
    "Thurs, Dec 3",
    "Sunday the 29th of November",
    "Sunday, the 29th of November",
    "Sunday 9/1",
    "Montag, 30.11.",
    "Monday 11/30",
    "Monday 30/11",
    "11/30\uff08\u6708\uff09",
    "Montag, 30.November",
    "Sonntag, den 29. November",
    "Sunday, the 29th of November",
    "Monday 30th November",
    "until Sunday, Nov 29, 2026. Extra points on Monday, Nov 30.",
    "Monday, Nov 30: 2000 bonus points.",
    "Sonntag, 29. November",
    "Sonnabend, den 28. November",
    "So., 29. Nov.",
    "Mi., 2. Dez.",
    "So, 29.11.",
    "Sonntag, 29. Okt",
    "dimanche 29 novembre",
    "dim. 29 nov.",
    "dim. 1er d\u00e9c.",
    "mer. 2 d\u00e9c.",
    "dimanche 29 novembre 2026 au lundi 7 d\u00e9cembre",
    "11\u670829\u65e5\uff08\u65e5\uff09",
    "2026\u5e7411\u670829\u65e5\uff08\u65e5\uff09\u304b\u308912\u67086\u65e5\uff08\u65e5\uff09\u307e\u3067",
    "11\u670829\u65e5(\u65e5)",
    "11\u670829\u65e5\uff08\u65e5\u66dc\uff09",
    "11\u670829\u65e5 \u65e5\u66dc",
    "11\u670829\u65e5\u65e5\u66dc\u65e5",
]
WITH_YEAR = [
    "Sunday, Nov 29, 2026",
    "Sunday, Nov 29, 2026 through Sunday, Dec 6, 2026.",
    "Sun, Nov 29th 2026",
    "Sunday the 29th of November 2026",
    "Sunday 9/1/2026",
    "Montag, 30.11.2026",
    "Monday 11/30/2026",
    "Monday 30/11/2026",
    "11/30/2026\uff08\u6708\uff09",
    "Sonntag, 29. November 2026",
    "So., 29. Nov. 2026",
    "So, 29.11.2026",
    "dimanche 29 novembre 2026",
    "dim. 1er d\u00e9c. 2026",
    "2026\u5e7411\u670829\u65e5\uff08\u65e5\uff09",
    "2026\u5e7411\u670829\u65e5\uff08\u65e5\uff09\u304b\u30892026\u5e7412\u67086\u65e5\uff08\u65e5\uff09\u307e\u3067",
    "2026\u5e7411\u670829\u65e5(\u65e5)",
    "2026\u5e7411\u670829\u65e5 \u65e5\u66dc",
]
NO_WEEKDAY_DATE = [
    "Black Friday deals end Nov 30.",
    "Black Friday : fin des offres le 30 novembre.",
    "Black Friday: bis 30. November",
    "Sale ends Nov 30.",
    "Black Friday Angebote bis 30. November.",
    "Ab Donnerstag sind alle Marken 30 % reduziert.",
    "Thursday only: 2 decks for $50.",
    "Des jeudi : 2 juniors gratuits.",
    "",
]


@pytest.mark.parametrize("cell", YEARLESS)
def test_a_weekday_date_without_its_own_year_is_flagged(cell):
    assert yearless_weekday_dates(cell) != []


@pytest.mark.parametrize("cell", WITH_YEAR + NO_WEEKDAY_DATE)
def test_a_dated_weekday_or_a_name_without_a_date_is_not_flagged(cell):
    assert yearless_weekday_dates(cell) == []


def test_the_second_yearless_date_of_a_cell_is_the_one_reported():
    cell = "Sunday, Nov 29, 2026 through Sunday, Dec 6."
    assert yearless_weekday_dates(cell) == ["Sunday, Dec 6"]


def test_a_cell_is_reported_by_its_line_id_and_column():
    text = 'id,en-US\nL1,Sunday Nov 29 2026\nL2,"Sunday, Nov 29"\n'
    assert yearless_cells(text) == [("L2", "en-US")]


def test_a_semicolon_file_is_read_with_its_delimiter():
    assert yearless_cells("id;en-US\nL1;Sunday, Nov 29\n") == [("L1", "en-US")]


def test_a_windows_1252_file_is_read_with_its_real_encoding():
    assert demo_text("Sonntag, 29. M\u00e4rz".encode("cp1252")) == "Sonntag, 29. M\u00e4rz"


DEMO_FILES = sorted(DEMO.rglob("*.csv"))


@pytest.mark.parametrize("path", DEMO_FILES, ids=lambda p: str(p.relative_to(DEMO)))
def test_a_weekday_date_in_the_demo_copy_states_its_year(path):
    assert yearless_cells(demo_text(path.read_bytes())) == []
