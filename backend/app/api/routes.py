"""Endpoints de la API de tasas e indicadores del INEGI."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.calculators import (
    CalculationError,
    build_reference,
    calculate_rate,
    compare,
    interpret,
    observation_for_year,
)
from app.inegi_catalog import (
    ALL_SERIES_KEYS,
    ENTITIES,
    INDICATORS,
    LIFE_EXPECTANCY_KEY,
    MATERNAL_DEATHS_KEY,
    RATE_BY_ID,
    RATES,
)
from app.inegi_client import INEGIError, client
from app.schemas import (
    CalculateRequest,
    CalculateResult,
    EntityOut,
    InputSpecOut,
    Observation,
    RateOut,
    ReferenceOut,
    SeriesOut,
)

router = APIRouter(prefix="/api")


@router.get("/health")
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "inegi_snapshot_generated_at": client.snapshot_generated_at,
        "indicators": len(ALL_SERIES_KEYS),
        "rates": len(RATES),
    }


@router.get("/entities", response_model=list[EntityOut])
def entities() -> list[EntityOut]:
    return [EntityOut(code=entity.code, name=entity.name) for entity in ENTITIES]


@router.get("/rates", response_model=list[RateOut])
def rates() -> list[RateOut]:
    return [_rate_out(rate_id) for rate_id in RATE_BY_ID]


@router.get("/rates/{rate_id}", response_model=RateOut)
def rate_detail(rate_id: str) -> RateOut:
    if rate_id not in RATE_BY_ID:
        raise HTTPException(status_code=404, detail="Tasa no encontrada")
    return _rate_out(rate_id)


def _rate_out(rate_id: str) -> RateOut:
    rate = RATE_BY_ID[rate_id]
    inputs = []
    if rate.numerator:
        inputs.append(InputSpecOut(**rate.numerator.__dict__))
    if rate.denominator:
        inputs.append(InputSpecOut(**rate.denominator.__dict__))
    return RateOut(
        id=rate.id,
        name=rate.name,
        description=rate.description,
        magnitude=rate.magnitude,
        unit=rate.unit,
        formula=rate.formula,
        inputs=inputs,
        reference_key=rate.reference_key,
        notes=rate.notes,
        sources=list(rate.sources),
    )


def _valid_series_key(key: str) -> bool:
    return key in ALL_SERIES_KEYS


def _get_series(key: str, entity: str, refresh: bool = False) -> SeriesOut:
    if not _valid_series_key(key):
        raise HTTPException(status_code=404, detail="Serie no encontrada")
    try:
        return client.get_series(key, entity, refresh=refresh)
    except INEGIError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/data/{key}", response_model=SeriesOut)
def data(key: str, entity: str = "00", refresh: bool = False) -> SeriesOut:
    return _get_series(key, entity, refresh)


@router.get("/rates/{rate_id}/reference", response_model=ReferenceOut)
def reference(
    rate_id: str,
    entity: str = "00",
    year: str | None = None,
    refresh: bool = False,
) -> ReferenceOut:
    if rate_id not in RATE_BY_ID:
        raise HTTPException(status_code=404, detail="Tasa no encontrada")
    key = RATE_BY_ID[rate_id].reference_key
    if key is None:
        return ReferenceOut(available=False, source="Sin indicador de referencia en el INEGI")
    series = _get_series(key, entity, refresh)
    label = _series_label(key)
    return build_reference(series.observations, year, f"{label} · {series.source}")


def _series_label(key: str) -> str:
    if key == LIFE_EXPECTANCY_KEY:
        return "INEGI/CONAPO. Esperanza de vida al nacimiento"
    if key == MATERNAL_DEATHS_KEY:
        return "INEGI. Defunciones maternas derivadas de la razón publicada"
    return f"INEGI. {INDICATORS[key].name}"


def _shared_year(
    numerator: SeriesOut,
    denominator: SeriesOut,
    requested: str | None,
) -> str:
    numerator_years = {item.year for item in numerator.observations}
    denominator_years = {item.year for item in denominator.observations}
    common = sorted(numerator_years & denominator_years, reverse=True)
    if not common:
        raise CalculationError("No hay un año con datos para ambas variables")
    if requested:
        if requested not in common:
            raise CalculationError(
                f"No hay datos del INEGI para el año {requested} en ambas variables"
            )
        return requested
    return common[0]


def _value_in_year(series: SeriesOut, year: str) -> Observation:
    observation = observation_for_year(series.observations, year)
    if observation is None:
        raise CalculationError(f"No hay datos del INEGI para el año {year}")
    return observation


@router.post("/calculate", response_model=CalculateResult)
def calculate(request: CalculateRequest) -> CalculateResult:
    rate = RATE_BY_ID[request.rate_id]
    inputs: dict[str, float] = {}
    input_source: str = "user"
    year = request.year

    try:
        if request.use_inegi_inputs:
            if not rate.numerator or not rate.denominator:
                raise CalculationError("Esta tasa no se calcula con conteos del INEGI")
            numerator_series = _get_series(
                rate.numerator.indicator_key, request.entity, request.refresh
            )
            denominator_series = _get_series(
                rate.denominator.indicator_key, request.entity, request.refresh
            )
            year = _shared_year(numerator_series, denominator_series, request.year)
            numerator = _value_in_year(numerator_series, year).value
            denominator = _value_in_year(denominator_series, year).value
            inputs = {"numerator": numerator, "denominator": denominator}
            computed = calculate_rate(numerator, denominator, rate.magnitude)
            input_source = "inegi"
        elif request.numerator is not None and request.denominator is not None:
            inputs = {
                "numerator": request.numerator,
                "denominator": request.denominator,
            }
            computed = calculate_rate(request.numerator, request.denominator, rate.magnitude)
            input_source = "user"
        elif request.value is not None:
            computed = request.value
            input_source = "user"
        else:
            raise CalculationError(
                "Proporciona numerador y denominador, un valor propio o usa los datos del INEGI"
            )
    except CalculationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    reference = ReferenceOut(available=False, source="Sin indicador de referencia en el INEGI")
    if rate.reference_key:
        series = _get_series(rate.reference_key, request.entity, request.refresh)
        reference = build_reference(
            series.observations,
            year,
            f"{_series_label(rate.reference_key)} · {series.source}",
            allow_fallback=True,
        )

    comparison = compare(computed, reference)
    return CalculateResult(
        rate_id=rate.id,
        entity=request.entity,
        year=year,
        computed=round(computed, 4),
        magnitude=rate.magnitude,
        unit=rate.unit,
        formula=rate.formula,
        input_source="inegi" if input_source == "inegi" else "user",
        inputs=inputs,
        reference=reference,
        comparison=comparison,
        interpretation=interpret(comparison, rate.unit, year),
    )
