"""Point d'entree de l'API du portail (FastAPI) : etat des applis du foyer, rien d'autre."""

import asyncio
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress

from fastapi import FastAPI, Response

from app.checker import HealthChecker
from app.services import SERVICES


def create_app(checker: HealthChecker | None = None) -> FastAPI:
    """Fabrique de l'appli : uvicorn app.main:create_app --factory."""
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s : %(message)s")
    # httpx trace chaque requete en INFO : 9 lignes a chaque passage.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    checker = checker or HealthChecker(SERVICES)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        task = asyncio.create_task(checker.run())
        try:
            yield
        finally:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task

    app = FastAPI(title="portail-foyer", lifespan=lifespan)

    @app.get("/api/health")
    async def health(response: Response) -> dict:
        """Dernier etat connu : n'appelle jamais les applis."""
        response.headers["Cache-Control"] = "no-store"
        return {"checkedAt": checker.checked_at, "apps": checker.apps}

    return app
