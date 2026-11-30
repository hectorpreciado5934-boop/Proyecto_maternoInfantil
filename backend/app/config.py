"""Configuración del servicio."""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from pathlib import Path

logging.getLogger("httpx").setLevel(logging.WARNING)

BACKEND_DIR = Path(__file__).resolve().parents[1]
PLACEHOLDER_TOKEN = "TOKEN"


def _load_env_file(path: Path) -> None:
    """Lee un archivo .env sencillo sin sobrescribir variables ya definidas."""
    if not path.is_file():
        return
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except OSError:
        return
    for raw_line in lines:
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export ") :].strip()
        key, separator, value = line.partition("=")
        if not separator:
            continue
        key = key.strip()
        if not key:
            continue
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {'"', "'"}:
            value = value[1:-1]
        os.environ.setdefault(key, value)


def _load_env_files() -> None:
    """Carga backend/.env y la raíz del proyecto; el entorno siempre tiene prioridad."""
    candidates: list[Path] = []
    override = os.getenv("ENV_FILE")
    if override:
        candidates.append(Path(override).expanduser())
    candidates.extend((BACKEND_DIR / ".env", BACKEND_DIR.parent / ".env"))
    for path in candidates:
        _load_env_file(path)


@dataclass(frozen=True)
class Settings:
    inegi_token: str
    cache_ttl_seconds: int
    snapshot_path: Path
    cors_origins: tuple[str, ...]
    request_timeout: float

    @property
    def inegi_token_configured(self) -> bool:
        token = self.inegi_token.strip()
        return bool(token) and token.upper() != PLACEHOLDER_TOKEN


def load_settings() -> Settings:
    raw_origins = os.getenv("CORS_ORIGINS", "*")
    origins = tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip())
    raw_token = os.getenv("INEGI_TOKEN", PLACEHOLDER_TOKEN)
    return Settings(
        # Equivalente a process.env.INEGI_TOKEN?.trim(): sin espacios ni saltos de línea.
        inegi_token=raw_token.strip() or PLACEHOLDER_TOKEN,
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


_load_env_files()
settings = load_settings()
