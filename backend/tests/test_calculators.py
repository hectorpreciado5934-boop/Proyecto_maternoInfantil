from __future__ import annotations

import pytest

from app.calculators import CalculationError, calculate_rate, compare, interpret
from app.schemas import Observation, ReferenceOut


def test_calculate_rate() -> None:
    assert calculate_rate(15, 1500, 1000) == pytest.approx(10.0)
    assert calculate_rate(1, 8, 100) == pytest.approx(12.5)


@pytest.mark.parametrize("numerator,denominator", [(-1, 100), (1, 0), (1, -2)])
def test_calculate_rate_rejects_invalid_values(numerator: float, denominator: float) -> None:
    with pytest.raises(CalculationError):
        calculate_rate(numerator, denominator, 1000)


def test_compare_and_interpret() -> None:
    reference = ReferenceOut(
        available=True,
        year="2022",
        value=10.0,
        series=[Observation(year="2022", value=10.0)],
        source="INEGI",
    )
    result = compare(12.0, reference)
    assert result.relation == "above"
    assert result.percent_difference == pytest.approx(20.0)
    assert "superior" in interpret(result, "por cada 1 000", "2025")
    assert "2022" in interpret(result, "por cada 1 000", "2025")
