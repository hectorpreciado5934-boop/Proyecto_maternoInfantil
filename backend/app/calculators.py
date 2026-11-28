"""Funciones puras de cálculo y comparación de tasas."""

from __future__ import annotations

from app.schemas import ComparisonOut, Observation, ReferenceOut


class CalculationError(ValueError):
    """Error de validación en los datos de entrada del cálculo."""


def calculate_rate(numerator: float, denominator: float, magnitude: float) -> float:
    if denominator <= 0:
        raise CalculationError("El denominador debe ser mayor que cero")
    if numerator < 0:
        raise CalculationError("El numerador no puede ser negativo")
    if magnitude <= 0:
        raise CalculationError("La magnitud debe ser mayor que cero")
    return numerator / denominator * magnitude


def observation_for_year(observations: list[Observation], year: str | None) -> Observation | None:
    if not observations:
        return None
    if year is None:
        return max(observations, key=lambda item: item.year)
    for observation in observations:
        if observation.year == year:
            return observation
    return None


def build_reference(
    series: list[Observation],
    year: str | None,
    source: str,
    allow_fallback: bool = False,
) -> ReferenceOut:
    observation = observation_for_year(series, year)
    if observation is None and allow_fallback:
        observation = observation_for_year(series, None)
    if observation is None:
        return ReferenceOut(available=False, source=source)
    return ReferenceOut(
        available=True,
        year=observation.year,
        value=observation.value,
        series=series,
        source=source,
    )


def compare(value: float, reference: ReferenceOut) -> ComparisonOut:
    if not reference.available or reference.value is None:
        return ComparisonOut(
            available=False, reference_year=reference.year, source=reference.source
        )

    difference = value - reference.value
    if abs(difference) < 1e-9:
        relation = "equal"
    elif difference > 0:
        relation = "above"
    else:
        relation = "below"

    percent = None if reference.value == 0 else difference / reference.value * 100
    return ComparisonOut(
        available=True,
        difference=difference,
        percent_difference=percent,
        relation=relation,
        reference_year=reference.year,
        source=reference.source,
    )


def interpret(comparison: ComparisonOut, unit: str, computed_year: str | None = None) -> str:
    if not comparison.available or comparison.percent_difference is None:
        return "No hay un valor de referencia del INEGI para la entidad seleccionada."
    delta = abs(comparison.percent_difference)
    year_note = ""
    if computed_year and comparison.reference_year and computed_year != comparison.reference_year:
        year_note = f" de {comparison.reference_year}"
    if comparison.relation == "equal":
        return f"El valor calculado coincide con el dato de referencia del INEGI{year_note}."
    direction = "superior" if comparison.relation == "above" else "inferior"
    return (
        f"El valor calculado es {direction} al dato del INEGI{year_note} por "
        f"{delta:.2f}% ({unit})."
    )
