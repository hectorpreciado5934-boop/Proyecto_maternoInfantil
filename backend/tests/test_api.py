from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_and_catalog() -> None:
    assert client.get("/api/health").json()["status"] == "ok"
    entities = client.get("/api/entities").json()
    assert entities[0]["code"] == "00"
    assert len(entities) == 33
    rates = client.get("/api/rates").json()
    assert "mortalidad_infantil" in {rate["id"] for rate in rates}


def test_series_from_snapshot() -> None:
    response = client.get("/api/data/births", params={"entity": "09"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["entity"] == "09"
    assert payload["observations"][0]["year"] == "2025"


def test_calculate_with_inegi_inputs() -> None:
    response = client.post(
        "/api/calculate",
        json={
            "rate_id": "mortalidad_infantil",
            "entity": "09",
            "year": "2023",
            "use_inegi_inputs": True,
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["input_source"] == "inegi"
    assert payload["year"] == "2023"
    assert payload["computed"] > 0
    assert payload["reference"]["year"] == "2022"
    assert payload["comparison"]["available"] is True


def test_maternal_mortality_rate() -> None:
    rates = {rate["id"] for rate in client.get("/api/rates").json()}
    assert "mortalidad_materna" in rates

    derived = client.get("/api/data/maternal_deaths", params={"entity": "00"})
    assert derived.status_code == 200
    assert derived.json()["observations"][0]["value"] > 0

    response = client.post(
        "/api/calculate",
        json={"rate_id": "mortalidad_materna", "numerator": 40, "denominator": 100000},
    )
    assert response.status_code == 200
    assert response.json()["computed"] == 40.0
    assert response.json()["reference"]["available"] is True


def test_calculate_with_user_value() -> None:
    response = client.post(
        "/api/calculate",
        json={"rate_id": "esperanza_vida", "entity": "00", "value": 75.0},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["computed"] == 75.0
    assert payload["comparison"]["available"] is True


def test_calculate_rejects_zero_denominator() -> None:
    response = client.post(
        "/api/calculate",
        json={
            "rate_id": "natalidad",
            "numerator": 10,
            "denominator": 0,
        },
    )
    assert response.status_code == 400


def test_unknown_rate() -> None:
    assert client.get("/api/rates/nope").status_code == 404


def test_chart_keys_for_compound_and_direct_rates() -> None:
    rates = {rate["id"]: rate for rate in client.get("/api/rates").json()}
    assert rates["mortalidad_neonatal"]["chart_key"] == "births"
    assert rates["mortalidad_niñez"]["chart_key"] == "births"
    assert rates["mortalidad_infantil"]["chart_key"] == "tmi_published"
    assert rates["natalidad"]["chart_key"] == "births"
    assert rates["fecundidad_global"]["chart_key"] == "tfr"
    assert rates["fecundidad_global"]["inputs"] == []


def test_calculate_compound_rate_uses_inegi_denominator() -> None:
    response = client.post(
        "/api/calculate",
        json={
            "rate_id": "mortalidad_neonatal",
            "entity": "09",
            "year": "2023",
            "numerator": 500,
            "use_inegi_inputs": True,
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["input_source"] == "inegi"
    assert payload["year"] == "2023"
    assert payload["inputs"]["denominator"] > 0
    assert payload["computed"] > 0


def test_calculate_direct_indicator_from_inegi() -> None:
    response = client.post(
        "/api/calculate",
        json={
            "rate_id": "fecundidad_global",
            "entity": "00",
            "year": "2025",
            "use_inegi_inputs": True,
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["input_source"] == "inegi"
    assert payload["computed"] > 0
    assert payload["reference"]["available"] is True


def test_geographic_code_normalization() -> None:
    from app.inegi_client import INEGIClient

    assert INEGIClient._geo_code("00") == "00"
    assert INEGIClient._geo_code("0700") == "00"
    assert INEGIClient._geo_code("1") == "01"
    assert INEGIClient._geo_code("14") == "14"
