"""Configuración del servicio."""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from pathlib import Path

logging.getLogger("httpx").setLevel(logging.WARNING)


@dataclass(frozen=True)
class Settings:
    inegi_token: str
    cache_ttl_seconds: int
    snapshot_path: Path
    cors_origins: tuple[str, ...]
    request_timeout: float


def load_settings() -> Settings:
    raw_origins = os.getenv("CORS_ORIGINS", "*")
    origins = tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip())
    return Settings(
        inegi_token=os.getenv("INEGI_TOKEN", "TOKEN"),
        cache_ttl_seconds=int(os.getenv("INEGI_CACHE_TTL_SECONDS", "43200")),
        snapshot_path=Path(
            os.getenv(
                "INEGI_SNAPSHOT_PATH",
                Path(__file__).resolve().parent / "data" / "inegi_snapshot.json",
            )
        ),
        cors_origins=origins or ("*",),
        request_timeout=float(os.getenv("INEGI_REQUEST_TIMEOUT", "30")),
    )


settings = load_settings()
