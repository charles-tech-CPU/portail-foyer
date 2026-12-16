// Meteo via Open-Meteo (https://open-meteo.com) : gratuit, sans cle, sans compte.
import { WEATHER } from '../config.js'
import { fetchJson, invalidResponse } from './http.js'

const LABEL = 'Météo'

const URL = 'https://api.open-meteo.com/v1/forecast'

// Codes meteo WMO renvoyes par Open-Meteo -> icone et libelle courts
const CODES = [
  { codes: [0], day: '☀️', night: '🌙', label: 'Ensoleillé', nightLabel: 'Dégagé' },
  { codes: [1], day: '🌤️', night: '🌙', label: 'Plutôt ensoleillé', nightLabel: 'Plutôt dégagé' },
  { codes: [2], day: '⛅', night: '☁️', label: 'Éclaircies', nightLabel: 'Nuageux' },
  { codes: [3], day: '☁️', night: '☁️', label: 'Couvert' },
  { codes: [45, 48], day: '🌫️', night: '🌫️', label: 'Brouillard' },
  { codes: [51, 53, 55, 56, 57], day: '🌦️', night: '🌧️', label: 'Bruine' },
  { codes: [61, 63, 66], day: '🌧️', night: '🌧️', label: 'Pluie' },
  { codes: [65, 67], day: '🌧️', night: '🌧️', label: 'Forte pluie' },
  { codes: [80, 81, 82], day: '🌦️', night: '🌧️', label: 'Averses' },
  { codes: [71, 73, 75, 77, 85, 86], day: '🌨️', night: '🌨️', label: 'Neige' },
  { codes: [95, 96, 99], day: '⛈️', night: '⛈️', label: 'Orage' }
]

export function describe(code, isDay) {
  const entry = CODES.find(c => c.codes.includes(code))
  if (!entry) return { icon: '🌡️', label: '' }
  return {
    icon: isDay ? entry.day : entry.night,
    label: isDay ? entry.label : (entry.nightLabel ?? entry.label)
  }
}

// Heure locale "AAAA-MM-JJTHH:MM" (format renvoye par Open-Meteo avec timezone)
function localStamp(date) {
  const p = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`
}

// Champs dont l'affichage a besoin ; renvoie la raison du rejet, ou null si tout va bien
function checkShape(data) {
  const c = data?.current
  if (!c || !Number.isFinite(c.temperature_2m)) return 'meteo actuelle absente'
  const h = data.hourly
  if (!h || !Array.isArray(h.time)) return 'previsions horaires absentes'
  const columns = ['temperature_2m', 'weather_code', 'is_day', 'precipitation_probability']
  if (columns.some(k => !Array.isArray(h[k]) || h[k].length !== h.time.length)) return 'previsions horaires incompletes'
  return null
}

export async function fetchWeather(now = new Date(), { fetchImpl } = {}) {
  const params = new URLSearchParams({
    latitude: WEATHER.latitude,
    longitude: WEATHER.longitude,
    current: 'temperature_2m,weather_code,is_day',
    hourly: 'temperature_2m,weather_code,is_day,precipitation_probability',
    timezone: 'Europe/Paris',
    forecast_days: 2
  })
  const url = `${URL}?${params}`
  const data = await fetchJson(url, { label: LABEL, timeoutMs: WEATHER.timeoutMs, fetchImpl })
  const problem = checkShape(data)
  if (problem) throw invalidResponse(LABEL, url, problem)

  const current = {
    temperature: Math.round(data.current.temperature_2m),
    ...describe(data.current.weather_code, data.current.is_day === 1)
  }

  // Heures strictement a venir (l'heure en cours est deja la meteo actuelle)
  const stamp = localStamp(now)
  const h = data.hourly
  const hours = []
  for (let i = 0; i < h.time.length && hours.length < WEATHER.hours; i++) {
    if (h.time[i] <= stamp) continue
    // Open-Meteo renvoie null pour une valeur manquante : on saute l'heure plutot
    // que d'afficher un faux 0°
    if (!Number.isFinite(h.temperature_2m[i])) continue
    hours.push({
      hour: Number(h.time[i].slice(11, 13)),
      temperature: Math.round(h.temperature_2m[i]),
      rain: h.precipitation_probability[i],
      ...describe(h.weather_code[i], h.is_day[i] === 1)
    })
  }
  return { current, hours }
}
