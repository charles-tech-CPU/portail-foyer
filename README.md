# Portail Foyer

Page d'accueil de la tablette murale : une grille de grandes tuiles tactiles qui
ouvrent les applis du foyer, avec l'heure et la date en direct. Thème sombre, lisible
de loin, pensé pour rester affiché en permanence en plein écran (paysage).

Sixième projet du foyer, à côté de `lol-results`, `foot-results`, `tennis-results`,
`budget-foyer` et `calendrier-foyer`. Un frontend Vue 3 + Vite, et un petit backend
FastAPI sans base de données dont le seul rôle est de vérifier que les applis répondent.

## Tuiles

| Tuile | Taille | Lien |
|---|---|---|
| Budget | grande | https://serveur-foyer.tail0af124.ts.net:8283 |
| Calendrier | grande | https://serveur-foyer.tail0af124.ts.net:8284 |
| Tennis | petite | https://serveur-foyer.tail0af124.ts.net:8282 |
| Football | petite | https://serveur-foyer.tail0af124.ts.net:8281 |
| LoL | petite | https://serveur-foyer.tail0af124.ts.net:8280 |
| Caméra | petite | https://serveur-foyer.tail0af124.ts.net:8286 |
| Frigo & recettes | petite | https://serveur-foyer.tail0af124.ts.net:8287 |
| Assistant | petite | https://serveur-foyer.tail0af124.ts.net:8289 |
| Pokémon | petite, rangée du bas | https://serveur-foyer.tail0af124.ts.net:8290 |
| Photo, Spotify, Vocal | réservées | grisées, badge « Bientôt disponible » |

**Pour changer un lien, un libellé ou l'ordre des tuiles : `frontend/src/config.js`**
(seul fichier à modifier). Les icônes sont dessinées en SVG dans
`frontend/src/components/TileIcon.vue`, dans le même esprit que le favicon de chaque appli.

## Widgets de l'accueil

Réglages dans `frontend/src/config.js` (`WEATHER`, `CALENDAR`, `NIGHT`).

- **Météo** (en-tête) : [Open-Meteo](https://open-meteo.com), gratuit et sans clé, pour
  Lormont. Météo actuelle et 4 prochaines heures (probabilité de pluie affichée dès
  30 %), rafraîchie toutes les 15 min et au retour de veille de la tablette.
- **Prochain événement** (tuile Calendrier) : lu dans l'API de `calendrier-foyer`
  (`GET /api/events`, port 8384 en HTTPS, 8084 en HTTP), toutes les 5 min. Prochaine
  occurrence non cochée « fait » sur 30 jours ; un événement en cours compte encore.
  API injoignable : la tuile garde sa description habituelle, avec la mention
  « Prochain événement indisponible » (ou, si l'API a déjà répondu, le dernier
  événement connu, atténué). Le CORS du calendrier
  autorise par défaut le portail (`https://*.ts.net`, `http://*:8185`, `http://*:5178`) ;
  si `CORS_ALLOWED_ORIGINS` est défini sur le serveur, y ajouter ces origines.
- **Mode nuit** : de 22h à 7h, l'écran passe au noir et seule l'heure reste visible,
  atténuée. Un toucher rallume l'écran pendant 1 min (sans ouvrir la tuile touchée),
  chaque nouveau toucher prolonge.

## État des applis

Chaque tuile porte un indicateur en haut à droite : disque vert (en ligne) ou anneau
rouge (ne répond pas). Le backend interroge toutes les applis en parallèle toutes les
45 s, avec un timeout de 3 s, par le réseau Docker interne. `GET /api/health` renvoie le
dernier résultat gardé en mémoire, sans jamais appeler les applis :

```json
{"checkedAt": "2026-12-18T10:00:00Z", "apps": {"lol": "online", "budget": "offline"}}
```

Toute réponse HTTP compte comme « en ligne », même une erreur 404 ou 500 : on vérifie que
l'appli répond, pas que tout y fonctionne. Si le backend du portail est lent (plus de 5 s),
arrêté ou pas encore déployé, les tuiles n'affichent aucun indicateur.

| Clé (`id` de la tuile) | Adresse interrogée |
|---|---|
| `lol` | `http://lol-backend:8080/api/transfers/seasons` |
| `football` | `http://foot-backend:8081/api/palmares/scopes` |
| `tennis` | `http://tennis-backend:8082/api/team-ties/seasons?competition=DAVIS_CUP` |
| `budget` | `http://budget-backend:8083/` |
| `calendrier` | `http://calendrier-backend:8084/api/categories` |
| `frigo` | `http://recettes-backend:8085/` |
| `camera` | `http://camera-backend:8086/` |
| `lolmanager` (pas encore de tuile) | `http://lolmanager-backend:8087/` (port à confirmer) |
| `assistant` | `http://assistant-foyer-backend:8088/api/health` |
| `pokemon` | `http://pokemon-backend:8091/api/maps/clairmousse` |

### Ajouter une appli

1. Ajouter sa tuile dans `frontend/src/config.js`, avec un `id`.
2. Ajouter une ligne dans `backend/app/services.py`, avec le **même `id`** :
   `"monappli": "http://<service docker-compose>:<port interne>/<chemin>",`
   Choisir un chemin GET existant et peu coûteux (plusieurs backends écrivent un
   avertissement dans leur journal à chaque 404).
3. Compléter le tableau ci-dessus, puis reconstruire le backend et le frontend.

Un test du backend échoue si une tuile n'a pas sa ligne dans `services.py`.

### Déploiement

Dans le `docker-compose.yml` du serveur, sur le même réseau que les autres applis (aucun
port à publier ; adapter `build` à l'emplacement du dépôt) :

```yaml
  portail-foyer-backend:
    build: ./portail-foyer/backend
    container_name: portail-foyer-backend
    restart: unless-stopped
    mem_limit: 128m
```

L'image du frontend (`frontend/Dockerfile`) embarque `frontend/nginx.conf`, qui transmet
`/api/` à `portail-foyer-backend:8090`. Le nom est résolu à chaque requête par le DNS de
Docker : nginx démarre même si le backend est arrêté. Rien à modifier à la main dans le
conteneur ; après un changement : `docker compose build`, puis `docker compose up -d`.

## Lancer en local

```bash
cd frontend
npm install
npm run dev      # http://localhost:5178
```

Backend (facultatif : sans lui, pas d'indicateurs). Hors du réseau Docker, les noms de
services ne sont pas résolus : toutes les applis apparaissent en rouge.

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate          # Windows ; sous Linux : source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:create_app --factory --reload --port 8090
```

Tests et lint du backend : `pytest`, `ruff check .` et `ruff format --check .`.

Autres commandes du frontend : `npm run build` (fichiers statiques dans `frontend/dist/`),
`npm run preview`, `npm run lint`, `npm test` (tests `node --test`, sans
dépendance, Node 21 ou plus).

## Gestion des erreurs

Chaque widget (météo, prochain événement) est indépendant : un service injoignable
n'affecte ni l'autre widget ni les tuiles, qui sont de simples liens.

- Timeout sur chaque appel (`timeoutMs` dans `WEATHER` et `CALENDAR`) : jamais
  d'attente indéfinie.
- Toute erreur réseau est tracée dans la console avec son contexte : widget, URL,
  nature (`timeout`, `reseau`, `http`, `reponse-invalide`), statut, durée, cause.
- Réponse mal formée : rejetée (météo) ou entrées invalides écartées (calendrier),
  sans planter l'affichage.
- Météo jamais chargée : « Météo indisponible » ; échec après un succès : dernière
  météo atténuée, raison au survol.
- Un widget qui plante au rendu est remplacé par son contenu de repli
  (`WidgetBoundary.vue`) ; le reste de la page continue.

## Mise en page

- **Tablette en paysage** (1024×768, 1280×800, plein écran 1920×1080) : tout tient sans
  défilement. Les deux grandes tuiles occupent la rangée du haut, les trois petites celle
  du milieu, les quatre réservées celle du bas.
- **Tablette en portrait** : sans défilement non plus, les grandes tuiles passent sur
  toute la largeur.
- **Téléphone** : deux colonnes, défilement autorisé.

Sur la tablette, ajouter la page à l'écran d'accueil l'ouvre en plein écran, sans barre
d'adresse.

## Structure

```
backend/
  Dockerfile
  app/services.py             applis surveillees (une ligne par appli)
  app/checker.py              verification periodique, dernier etat en memoire
  app/main.py                 GET /api/health
frontend/
  Dockerfile                  build Vite, puis nginx
  nginx.conf                  fichiers statiques, /api/ vers le backend
  index.html
  public/favicon.svg
  src/
    config.js                 tuiles et liens
    App.vue                   en-tete + grille
    components/ClockHeader.vue  heure et date en direct
    components/WeatherWidget.vue  meteo (Open-Meteo)
    components/NextEvent.vue    prochain evenement du calendrier
    components/NightMode.vue    assombrissement de 22h a 7h
    components/WidgetBoundary.vue  isole un widget en panne
    services/                   appels Open-Meteo et calendrier-foyer (http.js : timeout, journal)
    composables/                horloge et rafraichissement periodique
    components/AppTile.vue      tuile (lien ou reservee)
    components/TileIcon.vue     icones SVG
    style.css                   theme sombre
```
