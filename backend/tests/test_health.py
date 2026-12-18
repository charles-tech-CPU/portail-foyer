import asyncio
import re
import time
from pathlib import Path

import httpx
from fastapi.testclient import TestClient

from app.checker import HealthChecker
from app.main import create_app
from app.services import SERVICES


def checker(handler, services, **kwargs) -> HealthChecker:
    return HealthChecker(services, transport=httpx.MockTransport(handler), **kwargs)


def test_toute_reponse_http_compte_comme_en_ligne():
    codes = {"ok": 200, "absent": 404, "erreur": 500}
    c = checker(lambda r: httpx.Response(codes[r.url.host]), {k: f"http://{k}/" for k in codes})
    asyncio.run(c.refresh())
    assert c.apps == {"ok": "online", "absent": "online", "erreur": "online"}


def test_appli_arretee_ou_adresse_invalide_sans_effet_sur_les_autres():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "arretee":
            raise httpx.ConnectError("Name or service not known")
        return httpx.Response(200)

    c = checker(handler, {"a": "http://arretee/", "b": "http://b:port/", "c": "http://c/"})
    asyncio.run(c.refresh())
    assert c.apps == {"a": "offline", "b": "offline", "c": "online"}


def test_applis_figees_coupees_par_le_timeout_et_verifiees_en_parallele():
    async def handler(_: httpx.Request) -> httpx.Response:
        await asyncio.sleep(30)
        return httpx.Response(200)

    c = checker(handler, {str(i): f"http://app{i}/" for i in range(9)}, timeout=0.2)
    started = time.monotonic()
    asyncio.run(c.refresh())
    assert set(c.apps.values()) == {"offline"}
    assert time.monotonic() - started < 1.5  # 9 x 0,2 s = 1,8 s si elles etaient interrogees l'une apres l'autre


def test_etat_rafraichi_periodiquement_et_survit_a_un_bug():
    calls = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        if calls == 1:
            raise RuntimeError("bug")
        return httpx.Response(200)

    async def scenario() -> None:
        c = checker(handler, {"a": "http://a/"}, interval=0.01)
        task = asyncio.create_task(c.run())
        async with asyncio.timeout(5):
            while calls < 3:
                await asyncio.sleep(0.01)
        task.cancel()
        assert c.apps == {"a": "online"}

    asyncio.run(scenario())


def test_api_renvoie_l_etat_en_memoire_sans_interroger_les_applis():
    calls = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(200)

    c = checker(handler, {"a": "http://a/"}, interval=3600)
    with TestClient(create_app(c)) as client:
        deadline = time.monotonic() + 5
        while not client.get("/api/health").json()["apps"] and time.monotonic() < deadline:
            time.sleep(0.01)
        for _ in range(20):
            response = client.get("/api/health")
    assert response.json()["apps"] == {"a": "online"}
    assert response.json()["checkedAt"]
    assert response.headers["cache-control"] == "no-store"
    assert calls == 1


def test_api_repond_avant_la_fin_de_la_premiere_verification():
    async def handler(_: httpx.Request) -> httpx.Response:
        await asyncio.sleep(30)
        return httpx.Response(200)

    c = checker(handler, {"a": "http://a/"}, timeout=30)
    with TestClient(create_app(c)) as client:
        assert client.get("/api/health").json() == {"checkedAt": None, "apps": {}}


def test_chaque_tuile_du_portail_est_surveillee():
    config = (Path(__file__).parents[2] / "frontend/src/config.js").read_text(encoding="utf-8")
    apps = config.split("export const APPS")[1].split("export const COMING_SOON")[0]
    tiles = set(re.findall(r"\bid: '([^']+)'", apps))
    assert tiles
    assert tiles <= SERVICES.keys()
