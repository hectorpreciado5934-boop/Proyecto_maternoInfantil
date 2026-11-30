"""Modelos de entrada y salida de la API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.inegi_catalog import ENTITY_BY_CODE, RATE_BY_ID


class Observation(BaseModel):
    year: str
    value: float


class EntityOut(BaseModel):
    code: str
    name: str


class InputSpecOut(BaseModel):
    key: str
    label: str
    indicator_key: str | None
    help: str


class RateOut(BaseModel):
    id: str
    name: str
    description: str
    magnitude: float
    unit: str
    formula: str
    inputs: list[InputSpecOut]
    reference_key: str | None
    chart_key: str | None
    notes: str
    sources: list[str]


class SeriesOut(BaseModel):
    key: str
    entity: str
    observations: list[Observation]
    source: Literal["inegi_api", "inegi_snapshot"]
    retrieved_at: str
    notice: str | None = None


class ReferenceOut(BaseModel):
    available: bool
    year: str | None = None
    value: float | None = None
    series: list[Observation] = Field(default_factory=list)
    source: str | None = None


class CalculateRequest(BaseModel):
    rate_id: str
    entity: str = "00"
    year: str | None = None
    numerator: float | None = None
    denominator: float | None = None
    value: float | None = None
    use_inegi_inputs: bool = False
    refresh: bool = False

    @field_validator("entity")
    @classmethod
    def validate_entity(cls, value: str) -> str:
        if value not in ENTITY_BY_CODE:
            raise ValueError("Entidad no válida")
        return value

    @field_validator("rate_id")
    @classmethod
    def validate_rate(cls, value: str) -> str:
        if value not in RATE_BY_ID:
            raise ValueError("Tasa no válida")
        return value

    @field_validator("numerator", "denominator", "value")
    @classmethod
    def validate_non_negative(cls, value: float | None) -> float | None:
        if value is not None and value < 0:
            raise ValueError("Los valores no pueden ser negativos")
        return value


class ComparisonOut(BaseModel):
    available: bool
    difference: float | None = None
    percent_difference: float | None = None
    relation: Literal["above", "below", "equal"] | None = None
    reference_year: str | None = None
    source: str | None = None


class CalculateResult(BaseModel):
    rate_id: str
    entity: str
    year: str | None
    computed: float
    magnitude: float
    unit: str
    formula: str
    input_source: Literal["user", "inegi"]
    inputs: dict[str, float] = Field(default_factory=dict)
    reference: ReferenceOut
    comparison: ComparisonOut
    interpretation: str
