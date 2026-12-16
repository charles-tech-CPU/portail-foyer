// Lecture seule de l'API de calendrier-foyer (meme endpoint que l'appli calendrier).
import { CALENDAR } from '../config.js'
import { fetchJson, invalidResponse } from './http.js'

const LABEL = 'Calendrier'

// AAAA-MM-JJ a partir des composantes LOCALES (jamais toISOString(), qui passe en UTC)
export function isoDate(date) {
  const p = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^\d{2}:\d{2}/

// Une occurrence exploitable : date AAAA-MM-JJ, titre, heures absentes ou "HH:MM..."
export function isValidOccurrence(o) {
  return o !== null && typeof o === 'object' &&
    typeof o.date === 'string' && DATE_RE.test(o.date) &&
    typeof o.title === 'string' &&
    (o.startTime == null || (typeof o.startTime === 'string' && TIME_RE.test(o.startTime))) &&
    (o.endTime == null || (typeof o.endTime === 'string' && TIME_RE.test(o.endTime)))
}

/**
 * Occurrences du calendrier entre from et to. Une reponse qui n'est pas une liste est
 * une erreur ; une entree mal formee est ecartee (et signalee) sans faire tomber les
 * autres, pour que le widget n'echoue jamais a l'affichage.
 */
export async function fetchOccurrences(from, to, { fetchImpl } = {}) {
  const params = new URLSearchParams({ from: isoDate(from), to: isoDate(to) })
  const url = `${CALENDAR.apiUrl}/events?${params}`
  const data = await fetchJson(url, { label: LABEL, timeoutMs: CALENDAR.timeoutMs, fetchImpl })
  if (!Array.isArray(data)) throw invalidResponse(LABEL, url, 'liste d\'evenements attendue')
  const valid = data.filter(isValidOccurrence)
  if (valid.length < data.length) {
    console.warn(`[${LABEL}] ${data.length - valid.length} evenement(s) mal forme(s) ignore(s) - GET ${url}`)
  }
  return valid
}

// "HH:MM:SS" ou "HH:MM" -> "HH:MM"
const hm = time => (time ? time.slice(0, 5) : null)

/**
 * Prochaine occurrence a venir parmi celles renvoyees par l'API : non cochee "fait",
 * journee entiere a partir d'aujourd'hui, ou avec horaire et pas encore terminee
 * (un evenement en cours compte encore). Ordre : date, journee entiere d'abord, heure.
 */
export function pickNext(occurrences, now = new Date()) {
  const today = isoDate(now)
  const nowHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const upcoming = occurrences.filter(o => {
    if (o.done || o.date < today) return false
    if (o.date > today || o.allDay) return true
    return (hm(o.endTime) ?? hm(o.startTime)) > nowHm
  })
  upcoming.sort((a, b) =>
    a.date.localeCompare(b.date) ||
    Number(b.allDay) - Number(a.allDay) ||
    (hm(a.startTime) ?? '').localeCompare(hm(b.startTime) ?? ''))
  return upcoming[0] ?? null
}
