// Etat des applis du foyer, lu dans le backend du portail (GET /api/health).
import { HEALTH } from '../config.js'
import { fetchJson, invalidResponse } from './http.js'

const LABEL = 'État des applis'
const STATES = ['online', 'offline']

/**
 * { id de tuile: 'online' | 'offline' }. Une valeur inconnue est ecartee : la tuile
 * n'affiche alors aucun indicateur. Rejette avec une FetchError si le backend ne repond pas.
 */
export async function fetchHealth({ fetchImpl } = {}) {
  const data = await fetchJson(HEALTH.url, { label: LABEL, timeoutMs: HEALTH.timeoutMs, fetchImpl })
  const apps = data?.apps
  if (apps === null || typeof apps !== 'object' || Array.isArray(apps)) {
    throw invalidResponse(LABEL, HEALTH.url, 'objet "apps" attendu')
  }
  return Object.fromEntries(Object.entries(apps).filter(([, state]) => STATES.includes(state)))
}
