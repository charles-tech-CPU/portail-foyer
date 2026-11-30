// Lecture seule de l'API de calendrier-foyer (meme endpoint que l'appli calendrier).
import { CALENDAR } from '../config'

// AAAA-MM-JJ a partir des composantes LOCALES (jamais toISOString(), qui passe en UTC)
export function isoDate(date) {
  const p = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

export async function fetchOccurrences(from, to) {
  const params = new URLSearchParams({ from: isoDate(from), to: isoDate(to) })
  const response = await fetch(`${CALENDAR.apiUrl}/events?${params}`)
  if (!response.ok) throw new Error(`Calendrier : HTTP ${response.status}`)
  return response.json()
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
