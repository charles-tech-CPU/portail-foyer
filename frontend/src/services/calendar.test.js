import { test, beforeEach, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { FAILURE, FetchError } from './http.js'
import { fetchOccurrences, isValidOccurrence, pickNext } from './calendar.js'

let errors, warnings
beforeEach(() => {
  errors = []
  warnings = []
  mock.method(console, 'error', (...args) => errors.push(args.join(' ')))
  mock.method(console, 'warn', (...args) => warnings.push(args.join(' ')))
})
afterEach(() => mock.restoreAll())

const respond = body => async () => ({ ok: true, status: 200, json: async () => body })
const FROM = new Date(2026, 11, 16)
const TO = new Date(2027, 0, 15)

test('l URL porte la plage de dates', async () => {
  let called
  await fetchOccurrences(FROM, TO, { fetchImpl: async url => { called = url; return respond([])() } })
  assert.match(called, /\/events\?from=2026-12-16&to=2027-01-15$/)
})

test('une reponse qui n est pas une liste est une erreur claire et tracee', async () => {
  const error = await fetchOccurrences(FROM, TO, { fetchImpl: respond({ error: 'oops' }) }).catch(e => e)
  assert.ok(error instanceof FetchError)
  assert.equal(error.kind, FAILURE.INVALID)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /\[Calendrier\].*liste d'evenements attendue/)
})

test('les entrees mal formees sont ecartees sans faire tomber les autres', async () => {
  const good = { date: '2026-12-20', title: 'Anniversaire', allDay: true }
  const data = [good, null, { title: 'sans date' }, { date: '20/12/2026', title: 'x' }, { date: '2026-12-21', title: 'y', startTime: 10 }]
  const result = await fetchOccurrences(FROM, TO, { fetchImpl: respond(data) })
  assert.deepEqual(result, [good])
  assert.match(warnings[0], /4 evenement\(s\) mal forme\(s\) ignore\(s\)/)
})

test('isValidOccurrence accepte les heures HH:MM et HH:MM:SS', () => {
  assert.ok(isValidOccurrence({ date: '2026-12-20', title: 'a', startTime: '09:30', endTime: '10:00:00' }))
  assert.ok(isValidOccurrence({ date: '2026-12-20', title: 'a', startTime: null }))
  assert.ok(!isValidOccurrence({ date: '2026-12-20', title: 'a', startTime: '9h' }))
})

test('pickNext : prochain evenement non fait, en cours compris', () => {
  const now = new Date(2026, 11, 16, 14, 0)
  const next = pickNext([
    { date: '2026-12-16', title: 'fini', startTime: '10:00', endTime: '11:00' },
    { date: '2026-12-16', title: 'fait', startTime: '15:00', done: true },
    { date: '2026-12-17', title: 'demain', startTime: '09:00' },
    { date: '2026-12-16', title: 'en cours', startTime: '13:30', endTime: '15:00' }
  ], now)
  assert.equal(next.title, 'en cours')
  assert.equal(pickNext([], now), null)
})
