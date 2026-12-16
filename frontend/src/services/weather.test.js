import { test, beforeEach, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { FAILURE } from './http.js'
import { fetchWeather } from './weather.js'

beforeEach(() => mock.method(console, 'error', () => {}))
afterEach(() => mock.restoreAll())

const respond = body => async () => ({ ok: true, status: 200, json: async () => body })
const NOW = new Date(2026, 11, 16, 14, 20)

function payload() {
  const time = ['2026-12-16T14:00', '2026-12-16T15:00', '2026-12-16T16:00', '2026-12-16T17:00', '2026-12-16T18:00', '2026-12-16T19:00']
  return {
    current: { temperature_2m: 8.6, weather_code: 3, is_day: 1 },
    hourly: {
      time,
      temperature_2m: [8, 9.4, null, 7, 6, 5],
      weather_code: [3, 61, 61, 3, 0, 0],
      is_day: [1, 1, 1, 0, 0, 0],
      precipitation_probability: [10, 60, 70, null, 0, 0]
    }
  }
}

test('reponse valide : meteo actuelle et heures a venir, valeurs manquantes sautees', async () => {
  const { current, hours } = await fetchWeather(NOW, { fetchImpl: respond(payload()) })
  assert.equal(current.temperature, 9)
  assert.equal(current.label, 'Couvert')
  // 16h a une temperature null : sautee plutot qu'affichee "0°"
  assert.deepEqual(hours.map(h => h.hour), [15, 17, 18, 19])
  assert.equal(hours[0].rain, 60)
})

test('meteo actuelle absente : erreur claire', async () => {
  const error = await fetchWeather(NOW, { fetchImpl: respond({ hourly: payload().hourly }) }).catch(e => e)
  assert.equal(error.kind, FAILURE.INVALID)
  assert.equal(error.message, 'Météo : réponse inattendue du service')
  assert.match(error.cause.message, /meteo actuelle absente/)
})

test('colonnes horaires de longueurs differentes : erreur claire, pas de plantage', async () => {
  const data = payload()
  data.hourly.weather_code.pop()
  const error = await fetchWeather(NOW, { fetchImpl: respond(data) }).catch(e => e)
  assert.equal(error.kind, FAILURE.INVALID)
  assert.match(error.cause.message, /incompletes/)
})

test('reponse vide ou null : erreur claire', async () => {
  for (const body of [null, {}, []]) {
    const error = await fetchWeather(NOW, { fetchImpl: respond(body) }).catch(e => e)
    assert.equal(error.kind, FAILURE.INVALID)
  }
})
