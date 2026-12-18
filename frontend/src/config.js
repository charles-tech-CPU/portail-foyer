// Tuiles du portail : c'est le seul fichier a modifier pour changer un lien, un
// libelle ou l'ordre des tuiles.
//
// id    : relie aussi la tuile a son etat (memes cles dans backend/app/services.py)
// size  : 'large' (Budget, Calendrier) ou 'small' (applis de resultats)
// icon  : nom d'une icone de components/TileIcon.vue
// color : couleur d'accent de la tuile (celle du favicon de l'appli)

const SERVER = 'https://serveur-foyer.tail0af124.ts.net'

export const APPS = [
  {
    id: 'budget',
    label: 'Budget',
    description: 'Dépenses et revenus du foyer',
    url: `${SERVER}:8283`,
    size: 'large',
    icon: 'budget',
    color: '#f5c451'
  },
  {
    id: 'calendrier',
    label: 'Calendrier',
    description: 'Agenda partagé du foyer',
    url: `${SERVER}:8284`,
    size: 'large',
    icon: 'calendrier',
    color: '#4f8df5'
  },
  {
    id: 'tennis',
    label: 'Tennis',
    description: 'Circuit ATP',
    url: `${SERVER}:8282`,
    size: 'small',
    icon: 'tennis',
    color: '#e0703f'
  },
  {
    id: 'football',
    label: 'Football',
    description: 'Championnats et coupes',
    url: `${SERVER}:8281`,
    size: 'small',
    icon: 'football',
    color: '#22c55e'
  },
  {
    id: 'lol',
    label: 'LoL',
    description: 'League of Legends esport',
    url: `${SERVER}:8280`,
    size: 'small',
    icon: 'lol',
    color: '#a78bfa'
  },
  {
    id: 'camera',
    label: 'Caméra',
    description: 'Vidéos de la caméra de surveillance',
    url: `${SERVER}:8286`,
    size: 'small',
    icon: 'camera',
    color: '#ef4444'
  },
  {
    id: 'frigo',
    label: 'Frigo & recettes',
    description: 'Recettes à partir de ton frigo',
    url: `${SERVER}:8287`,
    size: 'small',
    icon: 'fridge',
    color: '#14b8a6'
  },
  {
    id: 'assistant',
    label: 'Assistant',
    description: 'Brief du jour, devoirs et films',
    url: `${SERVER}:8289`,
    size: 'small',
    icon: 'assistant',
    color: '#f472b6'
  },
  {
    id: 'pokemon',
    label: 'Pokémon',
    description: "Explorer l'Orvalie",
    url: `${SERVER}:8290`,
    size: 'small',
    icon: 'creature',
    color: '#a3e635'
  }
]

// Tuiles reservees : affichees grisees, non cliquables, avec un badge "Bientot disponible".
export const COMING_SOON = [
  { id: 'photo', label: 'Photo', icon: 'photo' },
  { id: 'spotify', label: 'Spotify', icon: 'music' },
  { id: 'vocal', label: 'Vocal', icon: 'microphone' }
]

// ---------------------------------------------------------------------------
// Widgets de l'accueil
// ---------------------------------------------------------------------------

// Meteo : Open-Meteo (gratuit, sans cle). Coordonnees de Lormont (33).
export const WEATHER = {
  latitude: 44.8796,
  longitude: -0.5217,
  refreshMinutes: 15,
  // au-dela, l'appel est abandonne et la meteo est marquee comme indisponible
  timeoutMs: 10000,
  // nombre d'heures a venir affichees a cote de la meteo actuelle
  hours: 4
}

// Prochain evenement, lu dans l'API de calendrier-foyer. Comme le calendrier,
// l'API suit le protocole de la page : HTTPS via Tailscale, sinon HTTP en LAN.
// (globalThis.location plutot que window.location : fichier importable sous Node
// par les tests, ou location n'existe pas)
export const CALENDAR = {
  apiUrl: globalThis.location?.protocol === 'https:'
    ? `https://${globalThis.location.hostname}:8384/api`
    : `http://${globalThis.location?.hostname ?? 'localhost'}:8084/api`,
  refreshMinutes: 5,
  // au-dela, l'appel est abandonne (serveur fige, wifi qui decroche)
  timeoutMs: 8000,
  // on cherche le prochain evenement sur ce nombre de jours
  lookaheadDays: 30
}

// Point vert/rouge des tuiles, lu dans le backend du portail. Meme origine que la page :
// nginx (en dev : Vite) transmet /api a ce backend, ni CORS ni port supplementaire.
// Le backend verifie les applis toutes les 45 s ; ici on ne lit que son dernier resultat.
export const HEALTH = {
  url: '/api/health',
  refreshMinutes: 0.5,
  // au-dela, l'appel est abandonne et les indicateurs disparaissent
  timeoutMs: 5000
}

// Mode nuit : ecran fortement assombri (seule l'heure reste lisible) de startHour
// a endHour. Un toucher rallume l'ecran pendant wakeSeconds, sans ouvrir de tuile.
export const NIGHT = {
  startHour: 22,
  endHour: 7,
  wakeSeconds: 60
}
