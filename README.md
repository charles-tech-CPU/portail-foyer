# Portail Foyer

Page d'accueil de la tablette murale : une grille de grandes tuiles tactiles qui
ouvrent les applis du foyer, avec l'heure et la date en direct. Thème sombre, lisible
de loin, pensé pour rester affiché en permanence en plein écran (paysage).

Sixième projet du foyer, à côté de `lol-results`, `foot-results`, `tennis-results`,
`budget-foyer` et `calendrier-foyer`. Pas de backend ni de base de données pour
l'instant : uniquement un frontend Vue 3 + Vite.

## Tuiles

| Tuile | Taille | Lien |
|---|---|---|
| Budget | grande | https://serveur-foyer.tail0af124.ts.net:8283 |
| Calendrier | grande | https://serveur-foyer.tail0af124.ts.net:8284 |
| Tennis | petite | https://serveur-foyer.tail0af124.ts.net:8282 |
| Football | petite | https://serveur-foyer.tail0af124.ts.net:8281 |
| LoL | petite | https://serveur-foyer.tail0af124.ts.net:8280 |
| Photo, Spotify, Vocal, Frigo & recettes | réservées | grisées, badge « Bientôt disponible » |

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

## Lancer en local

```bash
cd frontend
npm install
npm run dev      # http://localhost:5178
```

Autres commandes : `npm run build` (fichiers statiques dans `frontend/dist/`),
`npm run preview`, `npm run lint`, `npm test` (tests `node --test`, sans dépendance).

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
frontend/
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
