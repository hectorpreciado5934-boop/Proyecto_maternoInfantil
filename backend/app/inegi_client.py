"""Cliente de los servicios públicos del INEGI con caché y respaldo local."""

from __future__ import annotations

import json
import threading
from dataclasses import dataclass
from datetime import UTC, datetime

import httpx

from app.config import settings
from app.inegi_catalog import (
    API_BASE_URL,
    INDICATORS,
    LIFE_EXPECTANCY_KEY,
    LIFE_EXPECTANCY_PXQ,
    MATERNAL_DEATHS_KEY,
    MATERNAL_MORTALITY_KEY,
    TABULADO_BASE_URL,
    tabulado_entity_name,
)
from app.schemas import Observation, SeriesOut


class INEGIError(RuntimeError):
    """Fallo al consultar el INEGI."""


@dataclass
class CachedSeries:
    observations: list[Observation]
    fetched_at: datetime
    source: str


class INEGIClient:
    def __init__(self) -> None:
        self._cache: dict[tuple[str, str], CachedSeries] = {}
        self._lock = threading.Lock()
        self._snapshot_generated_at: str | None = None
        self._load_snapshot()

    def _load_snapshot(self) -> None:
        if not settings.snapshot_path.exists():
            return
        payload = json.loads(settings.snapshot_path.read_text(encoding="utf-8"))
        self._snapshot_generated_at = payload.get("generated_at")
        fetched_at = self._parse_timestamp(self._snapshot_generated_at)
        for key, by_entity in payload.get("series", {}).items():
            for entity, observations in by_entity.items():
                self._cache[(key, entity)] = CachedSeries(
                    observations=[
                        Observation(year=str(item["year"]), value=float(item["value"]))
                        for item in sorted(
                            observations, key=lambda item: str(item["year"]), reverse=True
                        )
                    ],
                    fetched_at=fetched_at,
                    source="inegi_snapshot",
                )

    @staticmethod
    def _parse_timestamp(value: str | None) -> datetime:
        if not value:
            return datetime.min.replace(tzinfo=UTC)
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return datetime.min.replace(tzinfo=UTC)

    @property
    def snapshot_generated_at(self) -> str | None:
        return self._snapshot_generated_at

    def _is_fresh(self, cached: CachedSeries) -> bool:
        age = (datetime.now(UTC) - cached.fetched_at).total_seconds()
        return 0 <= age < settings.cache_ttl_seconds

    def get_series(self, key: str, entity: str, refresh: bool = False) -> SeriesOut:
        if key == MATERNAL_DEATHS_KEY:
            return self._derive_maternal_deaths(entity, refresh)

        cached = self._cache.get((key, entity))
        if cached and not refresh and self._is_fresh(cached):
            return self._to_out(key, entity, cached)

        with self._lock:
            try:
                fresh = self._fetch_live(key, entity)
            except INEGIError:
                if cached:
                    return self._to_out(key, entity, cached)
                raise
            self._cache[(key, entity)] = fresh
            return self._to_out(key, entity, fresh)

    @staticmethod
    def _to_out(key: str, entity: str, cached: CachedSeries) -> SeriesOut:
        return SeriesOut(
            key=key,
            entity=entity,
            observations=cached.observations,
            source="inegi_api" if cached.source == "inegi_api" else "inegi_snapshot",
            retrieved_at=cached.fetched_at.isoformat(),
        )

    def _derive_maternal_deaths(self, entity: str, refresh: bool) -> SeriesOut:
        ratio = self.get_series(MATERNAL_MORTALITY_KEY, entity, refresh)
        births = self.get_series("births", entity, refresh)
        births_by_year = {item.year: item.value for item in births.observations}
        observations = [
            Observation(
                year=item.year,
                value=item.value * births_by_year[item.year] / 100000,
            )
            for item in ratio.observations
            if item.year in births_by_year and births_by_year[item.year] > 0
        ]
        if not observations:
            raise INEGIError("No hay años comunes para derivar las defunciones maternas")
        return SeriesOut(
            key=MATERNAL_DEATHS_KEY,
            entity=entity,
            observations=observations,
            source=ratio.source,
            retrieved_at=ratio.retrieved_at,
        )

    def _fetch_live(self, key: str, entity: str) -> CachedSeries:
        headers = {"Accept": "application/json", "User-Agent": "tasas-inegi/1.0"}
        timeout = settings.request_timeout
        fetched_at = datetime.now(UTC)

        if key == LIFE_EXPECTANCY_KEY:
            observations = self._fetch_life_expectancy(headers, timeout, entity)
        elif key in INDICATORS:
            observations = self._fetch_indicator(INDICATORS[key].inegi_id, entity, headers, timeout)
        else:
            raise INEGIError("Serie no disponible")

        if not observations:
            raise INEGIError("El INEGI no devolvió observaciones")
        return CachedSeries(observations=observations, fetched_at=fetched_at, source="inegi_api")

    @staticmethod
    def _fetch_indicator(
        indicator_id: str,
        entity: str,
        headers: dict[str, str],
        timeout: float,
    ) -> list[Observation]:
        url = (
            f"{API_BASE_URL}/INDICATOR/{indicator_id}/es/{entity}/false/BISE/2.0/"
            f"{settings.inegi_token}"
        )
        try:
            with httpx.Client() as client:
                response = client.get(
                    url, params={"type": "json"}, headers=headers, timeout=timeout
                )
                response.raise_for_status()
                payload = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise INEGIError(f"No se pudo consultar el indicador {indicator_id}") from exc

        if not isinstance(payload, dict) or not payload.get("Series"):
            raise INEGIError(f"Sin datos para el indicador {indicator_id}")

        observations: list[Observation] = []
        for item in payload["Series"][0].get("OBSERVATIONS") or []:
            raw = item.get("OBS_VALUE")
            if raw is None or item.get("TIME_PERIOD") is None:
                continue
            try:
                observations.append(Observation(year=str(item["TIME_PERIOD"]), value=float(raw)))
            except (TypeError, ValueError):
                continue
        return observations

    @staticmethod
    def _fetch_life_expectancy(
        headers: dict[str, str],
        timeout: float,
        entity: str,
    ) -> list[Observation]:
        try:
            with httpx.Client() as client:
                query_response = client.get(
                    f"{TABULADO_BASE_URL}/tabquery",
                    params={"pxq": LIFE_EXPECTANCY_PXQ},
                    headers=headers,
                    timeout=timeout,
                )
                query_response.raise_for_status()
                query = query_response.json()
                table_response = client.post(
                    f"{TABULADO_BASE_URL}/datatable",
                    json=query,
                    headers=headers,
                    timeout=timeout,
                )
                table_response.raise_for_status()
                table = table_response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise INEGIError("No se pudo consultar el tabulado de esperanza de vida") from exc

        periods = [item["label"] for item in table["heading"] if item["code"] == "Periodo"][0]
        sexes = [item["label"] for item in table["heading"] if item["code"] == "Sexo"][0]
        entities = [
            item["label"] for item in table["stub"] if item["code"] == "Entidad federativa"
        ][0]
        total_index = sexes.index("Total") if "Total" in sexes else 0
        entity_name = tabulado_entity_name(entity)
        try:
            row_index = entities.index(entity_name)
        except ValueError as exc:
            raise INEGIError(f"El tabulado no incluye la entidad {entity}") from exc
        col_count = table["colCount"]

        observations: list[Observation] = []
        for year_index, year in enumerate(periods):
            raw = table["data"][row_index * col_count + year_index * len(sexes) + total_index]
            text = str(raw).split("|")[0].strip()
            if not text or text in {"...", "ND", "-"}:
                continue
            try:
                observations.append(Observation(year=str(year), value=float(text)))
            except ValueError:
                continue
        return list(reversed(observations))


client = INEGIClient()
