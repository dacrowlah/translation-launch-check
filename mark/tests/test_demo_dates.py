"""The guard that no demo copy writes a weekday next to a date without its year, and the
guard's own probes."""

import pytest
from send_package import DEMO

from demo_dates import yearless_cells, yearless_weekday_dates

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


@pytest.mark.parametrize("name", sorted(path.name for path in DEMO.glob("*.csv")))
def test_a_weekday_date_in_the_demo_copy_states_its_year(name):
    assert yearless_cells((DEMO / name).read_text(encoding="utf-8")) == []
