import { test, beforeEach, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { FAILURE, FetchError, describeFailure, fetchJson } from './http.js'

const URL = 'https://h:8384/api/events'
let logs

beforeEach(() => {
  logs = []
  mock.method(console, 'error', (...args) => logs.push(args.join(' ')))
})
afterEach(() => mock.restoreAll())

const jsonResponse = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

// fetch qui ne repond jamais, sauf a etre annule par le signal (comme le vrai fetch)
const hangingFetch = (_url, { signal }) => new Promise((_resolve, reject) => {
  signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
})

test('reponse OK : renvoie le JSON, rien dans le journal', async () => {
  const data = await fetchJson(URL, { label: 'Calendrier', fetchImpl: async () => jsonResponse([1, 2]) })
  assert.deepEqual(data, [1, 2])
  assert.equal(logs.length, 0)
})

test('le signal d annulation est transmis a fetch', async () => {
  let received
  await fetchJson(URL, { fetchImpl: async (_u, init) => { received = init.signal; return jsonResponse({}) } })
  assert.ok(received instanceof AbortSignal)
})

test('timeout : la promesse est rejetee au lieu de rester en attente', async () => {
  const error = await fetchJson(URL, { label: 'Calendrier', timeoutMs: 30, fetchImpl: hangingFetch }).catch(e => e)
  assert.ok(error instanceof FetchError)
  assert.equal(error.kind, FAILURE.TIMEOUT)
  assert.equal(error.message, 'Calendrier : pas de réponse après 1 s')
  assert.ok(error.durationMs >= 25)
  assert.match(logs[0], /\[Calendrier\] GET https:\/\/h:8384\/api\/events a echoue \(timeout\)/)
})

test('timeout aussi pendant la lecture du corps', async () => {
  const fetchImpl = async (_u, { signal }) => ({
    ok: true,
    status: 200,
    json: () => hangingFetch(null, { signal })
  })
  const error = await fetchJson(URL, { timeoutMs: 30, fetchImpl }).catch(e => e)
  assert.equal(error.kind, FAILURE.TIMEOUT)
})

test('service injoignable : erreur reseau avec sa cause dans le journal', async () => {
  const fetchImpl = async () => { throw new TypeError('Failed to fetch') }
  const error = await fetchJson(URL, { label: 'Météo', fetchImpl }).catch(e => e)
  assert.equal(error.kind, FAILURE.NETWORK)
  assert.equal(error.message, 'Météo : service injoignable')
  assert.match(logs[0], /\(reseau\).*cause : Failed to fetch/)
})

test('statut HTTP en erreur : statut dans le message et le journal', async () => {
  const error = await fetchJson(URL, { label: 'Calendrier', fetchImpl: async () => jsonResponse(null, 503) }).catch(e => e)
  assert.equal(error.kind, FAILURE.HTTP)
  assert.equal(error.status, 503)
  assert.equal(error.message, 'Calendrier : erreur du service (HTTP 503)')
  assert.match(logs[0], /HTTP 503/)
})

test('corps qui n est pas du JSON : reponse invalide', async () => {
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token <') } })
  const error = await fetchJson(URL, { label: 'Calendrier', fetchImpl }).catch(e => e)
  assert.equal(error.kind, FAILURE.INVALID)
  assert.equal(error.message, 'Calendrier : réponse inattendue du service')
  assert.match(logs[0], /Unexpected token </)
})

test('une seule ligne de journal par echec', async () => {
  await fetchJson(URL, { fetchImpl: async () => jsonResponse(null, 500) }).catch(() => {})
  assert.equal(logs.length, 1)
})

test('describeFailure tolere une erreur incomplete', () => {
  assert.equal(describeFailure({}), '[http] GET ? a echoue (inconnu)')
})
