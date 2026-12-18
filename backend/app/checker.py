"""Interroge les applis en tache de fond et garde leur dernier etat connu en memoire."""

import asyncio
import logging
from datetime import UTC, datetime

import httpx

LOG = logging.getLogger(__name__)

ONLINE = "online"
OFFLINE = "offline"


class HealthChecker:
    def __init__(
        self,
        services: dict[str, str],
        interval: float = 45.0,
        timeout: float = 3.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.services = services
        self.interval = interval
        self.timeout = timeout
        self.transport = transport
        # Vide tant que la premiere verification n'est pas terminee : le frontend n'affiche alors rien.
        self.apps: dict[str, str] = {}
        self.checked_at: datetime | None = None

    async def _check(self, client: httpx.AsyncClient, app_id: str, url: str) -> str:
        try:
            # asyncio.timeout borne la duree TOTALE (celui de httpx s'applique a chaque etape). stream() rend
            # la main des les en-tetes : le corps n'est pas telecharge.
            async with asyncio.timeout(self.timeout), client.stream("GET", url):
                state, reason = ONLINE, ""
        except (httpx.HTTPError, httpx.InvalidURL, TimeoutError, OSError) as error:
            state, reason = OFFLINE, f" ({type(error).__name__} : {error})"
        # Seulement les changements d'etat, pour ne pas remplir le journal.
        if self.apps.get(app_id) != state:
            LOG.log(logging.INFO if state == ONLINE else logging.WARNING, "%s : %s%s", app_id, state, reason)
        return state

    async def refresh(self) -> None:
        """Verifie toutes les applis en parallele : une appli figee ne retarde pas les autres."""
        # trust_env=False : jamais de proxy pour des adresses internes. Pas de keep-alive : une connexion
        # fermee entre deux passages ne doit pas faire croire a une panne.
        async with httpx.AsyncClient(
            transport=self.transport,
            timeout=self.timeout,
            trust_env=False,
            limits=httpx.Limits(max_keepalive_connections=0),
        ) as client:
            states = await asyncio.gather(*(self._check(client, i, url) for i, url in self.services.items()))
        self.apps = dict(zip(self.services, states, strict=True))
        self.checked_at = datetime.now(UTC)

    async def run(self) -> None:
        while True:
            try:
                await self.refresh()
            except Exception:
                # Un bug ne doit pas arreter la surveillance. L'ancien etat n'est plus fiable : on l'oublie.
                LOG.exception("Verification des applis impossible")
                self.apps = {}
            await asyncio.sleep(self.interval)
