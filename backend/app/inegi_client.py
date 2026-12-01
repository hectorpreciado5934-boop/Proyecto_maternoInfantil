"""Cliente de los servicios públicos del INEGI con caché y respaldo local."""

from __future__ import annotations

import json
import logging
import threading
from dataclasses import dataclass
from datetime import UTC, datetime

import httpx

from app.config import settings
from app.inegi_catalog import (
    API_BASE_URL,
    INDICATORS,
    INEGI_BANK_FALLBACKS,
    INEGI_RECENT_ONLY,
    LIFE_EXPECTANCY_KEY,
    LIFE_EXPECTANCY_PXQ,
    MATERNAL_DEATHS_KEY,
    MATERNAL_MORTALITY_KEY,
    NATIONAL_CODE,
    TABULADO_BASE_URL,
    Indicator,
    tabulado_entity_name,
)
from app.schemas import Observation, SeriesOut

logger = logging.getLogger(__name__)


class INEGIError(RuntimeError):
    """Fallo al consultar el INEGI."""


@dataclass
class CachedSeries:
    observations: list[Observation]
    fetched_at: datetime
    source: str


def _error_details(payload: object) -> str | None:
    """Extrae el ErrorCode/ErrorInfo que devuelve el INEGI en sus fallos."""
    messages: list[str] = []
    if isinstance(payload, list):
        messages = [str(item) for item in payload if item is not None]
    elif isinstance(payload, dict):
        for key in ("ErrorInfo", "ErrorDetails", "ErrorCode", "error", "detail"):
            value = payload.get(key)
            if value is not None:
                messages.append(str(value))
    elif payload is not None:
        messages = [str(payload)]
    return " · ".join(messages) if messages else None


def _should_try_alternative(error: INEGIError) -> bool:
    """Solo cambia de banco cuando el INEGI respondió que no hay datos."""
    text = str(error)
    return any(
        marker in text
        for marker in ("ErrorCode:100", "No se encontraron resultados", "Sin datos", "HTTP 400")
    )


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

        entity = self._geo_code(entity)
        cached = self._cache.get((key, entity))
        if cached and not refresh and self._is_fresh(cached):
            return self._to_out(key, entity, cached)

        with self._lock:
            try:
                fresh = self._fetch_live(key, entity)
            except INEGIError as exc:
                if cached:
                    logger.warning(
                        "INEGI %s/%s: %s. Se usa la instantánea local.", key, entity, exc
                    )
                    return self._to_out(key, entity, cached, notice=str(exc))
                raise
            self._cache[(key, entity)] = fresh
            return self._to_out(key, entity, fresh)

    @staticmethod
    def _to_out(
        key: str,
        entity: str,
        cached: CachedSeries,
        notice: str | None = None,
    ) -> SeriesOut:
        return SeriesOut(
            key=key,
            entity=entity,
            observations=cached.observations,
            source="inegi_api" if cached.source == "inegi_api" else "inegi_snapshot",
            retrieved_at=cached.fetched_at.isoformat(),
            notice=notice,
        )

    def _derive_maternal_deaths(self, entity: str, refresh: bool) -> SeriesOut:
        ratio = self.get_series(MATERNAL_MORTALITY_KEY, entity, refresh)
        births = self.get_series("births", entity, refresh)
        births_by_year = {item.year: item.value for item in births.observations}
        observations = [
            Observation(
                year=item.year,
                value=round(item.value * births_by_year[item.year] / 100000),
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
            notice=ratio.notice or births.notice,
        )

    def _fetch_live(self, key: str, entity: str) -> CachedSeries:
        headers = {"Accept": "application/json", "User-Agent": "tasas-inegi/1.0"}
        timeout = settings.request_timeout
        fetched_at = datetime.now(UTC)

        if key == LIFE_EXPECTANCY_KEY:
            observations = self._fetch_life_expectancy(headers, timeout, entity)
        elif key in INDICATORS:
            observations = self._fetch_indicator(key, entity, headers, timeout)
        else:
            raise INEGIError("Serie no disponible")

        if not observations:
            raise INEGIError("El INEGI no devolvió observaciones")
        return CachedSeries(observations=observations, fetched_at=fetched_at, source="inegi_api")

    @staticmethod
    def _geo_code(entity: str) -> str:
        """Normaliza la clave geográfica: 00 para nacional y 01-32 para entidades."""
        code = str(entity).strip()
        if code in {"", "0", "000", "0000", "0700", "00000"}:
            return NATIONAL_CODE
        if code.isdigit() and len(code) == 1:
            return code.zfill(2)
        return code

    @staticmethod
    def _indicator_url(indicator_id: str, entity: str, bank: str) -> str:
        token = settings.inegi_token.strip()
        return (
            f"{API_BASE_URL}/INDICATOR/{indicator_id}/es/{entity}/"
            f"{INEGI_RECENT_ONLY}/{bank}/2.0/{token}"
        )

    @classmethod
    def _request_indicator(
        cls,
        indicator: Indicator,
        entity: str,
        bank: str,
        headers: dict[str, str],
        timeout: float,
    ) -> list[Observation]:
        token = settings.inegi_token.strip()
        if not token or not settings.inegi_token_configured:
            raise INEGIError("Token del INEGI no configurado (INEGI_TOKEN)")

        url = cls._indicator_url(indicator.inegi_id, entity, bank)
        try:
            with httpx.Client() as client:
                response = client.get(
                    url, params={"type": "json"}, headers=headers, timeout=timeout
                )
                if response.status_code >= 400:
                    try:
                        payload: object = response.json()
                    except ValueError:
                        payload = response.text[:300]
                    details = _error_details(payload)
                    raise INEGIError(
                        details
                        or f"HTTP {response.status_code} al consultar {indicator.inegi_id}"
                    )
                payload = response.json()
        except INEGIError:
            raise
        except (httpx.HTTPError, ValueError) as exc:
            raise INEGIError(
                f"No se pudo consultar {indicator.name} ({indicator.inegi_id}): {exc}"
            ) from exc

        if not isinstance(payload, dict):
            raise INEGIError(_error_details(payload) or "Respuesta no válida del INEGI")
        if not payload.get("Series"):
            raise INEGIError(
                _error_details(payload) or f"Sin datos para el indicador {indicator.inegi_id}"
            )

        observations: list[Observation] = []
        for item in payload["Series"][0].get("OBSERVATIONS") or []:
            raw = item.get("OBS_VALUE")
            if raw is None or item.get("TIME_PERIOD") is None:
                continue
            try:
                observations.append(Observation(year=str(item["TIME_PERIOD"]), value=float(raw)))
            except (TypeError, ValueError):
                continue
        if not observations:
            raise INEGIError(
                f"El indicador {indicator.inegi_id} ({indicator.name}) no tiene observaciones"
            )
        return observations

    @classmethod
    def _fetch_indicator(
        cls,
        key: str,
        entity: str,
        headers: dict[str, str],
        timeout: float,
    ) -> list[Observation]:
        indicator = INDICATORS[key]
        banks = [indicator.bank] + [
            bank for bank in INEGI_BANK_FALLBACKS if bank != indicator.bank
        ]
        errors: list[str] = []
        for bank in banks:
            try:
                return cls._request_indicator(indicator, entity, bank, headers, timeout)
            except INEGIError as exc:
                errors.append(f"{bank}: {exc}")
                logger.warning("Fallo INEGI %s/%s (%s): %s", key, entity, bank, exc)
                if not _should_try_alternative(exc):
                    break
        raise INEGIError(
            f"No se pudo consultar {indicator.name}. " + " | ".join(errors)
        )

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
