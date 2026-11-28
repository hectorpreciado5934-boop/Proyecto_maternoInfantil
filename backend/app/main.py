"""Aplicación FastAPI para la calculadora de tasas con datos del INEGI."""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import router
from app.config import settings

APP_DIR = Path(__file__).resolve().parent
DOCKER_FRONTEND_DIR = APP_DIR / "static"
LOCAL_FRONTEND_DIR = APP_DIR.parents[1] / "frontend" / "dist"

app = FastAPI(
    title="Calculadora de tasas INEGI",
    description=(
        "API de tasas demográficas calculadas con indicadores públicos del INEGI. "
        "Los datos se obtienen del Banco de Indicadores y de los tabulados interactivos."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

FRONTEND_DIR = next(
    (path for path in (DOCKER_FRONTEND_DIR, LOCAL_FRONTEND_DIR) if path.is_dir()),
    None,
)

if FRONTEND_DIR is not None:
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
else:

    @app.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {"message": "Calculadora de tasas INEGI", "docs": "/docs"}
