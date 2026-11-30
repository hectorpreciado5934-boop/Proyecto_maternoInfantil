from __future__ import annotations

from app.config import PLACEHOLDER_TOKEN, load_settings


def test_token_is_trimmed(monkeypatch) -> None:
    monkeypatch.setenv("INEGI_TOKEN", "  token-de-prueba  \n")
    settings = load_settings()
    assert settings.inegi_token == "token-de-prueba"
    assert settings.inegi_token_configured is True


def test_blank_token_is_not_configured(monkeypatch) -> None:
    monkeypatch.setenv("INEGI_TOKEN", "   \n\t ")
    settings = load_settings()
    assert settings.inegi_token == PLACEHOLDER_TOKEN
    assert settings.inegi_token_configured is False
