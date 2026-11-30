"""Genera una instantánea de datos reales del INEGI para uso sin conexión."""

from __future__ import annotations

import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import UTC, datetime
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import settings  # noqa: E402
from app.inegi_catalog import (  # noqa: E402
    API_BASE_URL,
    ENTITIES,
    INDICATORS,
    INEGI_RECENT_ONLY,
    LIFE_EXPECTANCY_KEY,
    LIFE_EXPECTANCY_PXQ,
    MATERNAL_DEATHS_KEY,
    MATERNAL_MORTALITY_KEY,
    TABULADO_BASE_URL,
)

OUTPUT = Path(__file__).resolve().parents[1] / "app" / "data" / "inegi_snapshot.json"
TOKEN = settings.inegi_token.strip()
HEADERS = {"Accept": "application/json", "User-Agent": "tasas-inegi/1.0"}
TIMEOUT = settings.request_timeout


def fetch_series(
    client: httpx.Client, indicator_id: str, geo: str, bank: str = "BISE"
) -> list[dict[str, object]]:
    url = (
        f"{API_BASE_URL}/INDICATOR/{indicator_id}/es/{geo}/"
        f"{INEGI_RECENT_ONLY}/{bank}/2.0/{TOKEN}"
    )
    for attempt in range(3):
        try:
            response = client.get(url, params={"type": "json"}, headers=HEADERS, timeout=TIMEOUT)
            response.raise_for_status()
            payload = response.json()
            break
        except httpx.HTTPError:
            if attempt == 2:
                raise
            time.sleep(1 + attempt)
    if not isinstance(payload, dict) or not payload.get("Series"):
        return []
    observations = payload["Series"][0].get("OBSERVATIONS") or []
    series: list[dict[str, object]] = []
    for observation in observations:
        raw = observation.get("OBS_VALUE")
        if raw is None or observation.get("TIME_PERIOD") is None:
            continue
        try:
            value = float(raw)
        except (TypeError, ValueError):
            continue
        series.append({"year": str(observation["TIME_PERIOD"]), "value": value})
    return series


def fetch_life_expectancy(client: httpx.Client) -> dict[str, list[dict[str, object]]]:
    query_response = client.get(
        f"{TABULADO_BASE_URL}/tabquery",
        params={"pxq": LIFE_EXPECTANCY_PXQ},
        headers=HEADERS,
        timeout=TIMEOUT,
    )
    query_response.raise_for_status()
    query = query_response.json()

    table_response = client.post(
        f"{TABULADO_BASE_URL}/datatable",
        json=query,
        headers=HEADERS,
        timeout=TIMEOUT,
    )
    table_response.raise_for_status()
    table = table_response.json()

    periods = [item["label"] for item in table["heading"] if item["code"] == "Periodo"][0]
    sexes = [item["label"] for item in table["heading"] if item["code"] == "Sexo"][0]
    entities = [item["label"] for item in table["stub"] if item["code"] == "Entidad federativa"][0]
    total_index = sexes.index("Total") if "Total" in sexes else 0
    col_count = table["colCount"]
    result: dict[str, list[dict[str, object]]] = {}

    for row_index, name in enumerate(entities):
        code = "00" if name == "Estados Unidos Mexicanos" else None
        if code is None:
            matches = [entity.code for entity in ENTITIES if entity.name == name]
            if not matches:
                continue
            code = matches[0]
        series: list[dict[str, object]] = []
        for year_index, year in enumerate(periods):
            offset = row_index * col_count + year_index * len(sexes) + total_index
            raw = table["data"][offset]
            text = str(raw).split("|")[0].strip()
            if not text or text in {"...", "ND", "-"}:
                continue
            try:
                series.append({"year": str(year), "value": float(text)})
            except ValueError:
                continue
        result[code] = list(reversed(series))
    return result


def main() -> None:
    snapshot: dict[str, object] = {
        "generated_at": datetime.now(UTC).isoformat(),
        "note": "Datos reales obtenidos de los servicios públicos del INEGI.",
        "api_base_url": API_BASE_URL,
        "tabulado_base_url": TABULADO_BASE_URL,
        "series": {},
    }
    series_by_key: dict[str, dict[str, list[dict[str, object]]]] = {
        key: {} for key in INDICATORS
    }
    tasks = [
        (key, indicator.inegi_id, indicator.bank, entity.code)
        for key, indicator in INDICATORS.items()
        for entity in ENTITIES
    ]

    with httpx.Client() as client:
        with ThreadPoolExecutor(max_workers=6) as pool:
            futures = {
                pool.submit(fetch_series, client, indicator_id, geo, bank): (key, geo)
                for key, indicator_id, bank, geo in tasks
            }
            for future in as_completed(futures):
                key, geo = futures[future]
                try:
                    series = future.result()
                except Exception as exc:
                    print(f"Fallo {key}/{geo}: {exc}", file=sys.stderr)
                    continue
                if series:
                    series_by_key[key][geo] = series

        births_by_entity = series_by_key["births"]
        derived: dict[str, list[dict[str, object]]] = {}
        for geo, observations in series_by_key[MATERNAL_MORTALITY_KEY].items():
            births = {
                str(item["year"]): float(item["value"])
                for item in births_by_entity.get(geo, [])
                if float(item["value"]) > 0
            }
            values = [
                {
                    "year": str(item["year"]),
                    "value": float(item["value"]) * births[str(item["year"])] / 100000,
                }
                for item in observations
                if str(item["year"]) in births
            ]
            if values:
                derived[geo] = values
        series_by_key[MATERNAL_DEATHS_KEY] = derived
        print(f"Defunciones maternas derivadas para {len(derived)} geografías.")

        print("Descargando esperanza de vida del tabulado del INEGI...")
        try:
            life = fetch_life_expectancy(client)
            series_by_key[LIFE_EXPECTANCY_KEY] = life
        except Exception as exc:
            print(f"Fallo esperanza de vida: {exc}", file=sys.stderr)

    snapshot["series"] = series_by_key
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    count = sum(len(geos) for geos in series_by_key.values())
    print(f"Instantánea guardada en {OUTPUT} ({count} series, {OUTPUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
