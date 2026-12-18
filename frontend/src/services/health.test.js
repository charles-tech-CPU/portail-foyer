import { test, beforeEach, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { FAILURE, FetchError } from './http.js'
import { fetchHealth } from './health.js'

beforeEach(() => mock.method(console, 'error', () => {}))
afterEach(() => mock.restoreAll())

const respond = body => async () => ({ ok: true, status: 200, json: async () => body })

test('renvoie l etat par tuile et ecarte les valeurs inconnues', async () => {
  const apps = { lol: 'online', budget: 'offline', tennis: 'bizarre', camera: null }
  assert.deepEqual(await fetchHealth({ fetchImpl: respond({ apps }) }), { lol: 'online', budget: 'offline' })
})

test('premiere verification pas encore faite : aucun etat', async () => {
  assert.deepEqual(await fetchHealth({ fetchImpl: respond({ checkedAt: null, apps: {} }) }), {})
})

test('reponse mal formee : erreur claire', async () => {
  for (const body of [null, {}, { apps: null }, { apps: ['lol'] }, { apps: 'ok' }]) {
    const error = await fetchHealth({ fetchImpl: respond(body) }).catch(e => e)
    assert.ok(error instanceof FetchError)
    assert.equal(error.kind, FAILURE.INVALID)
  }
})

test('backend absent (nginx renvoie la page HTML) : erreur et non un plantage', async () => {
  const html = async () => ({ ok: true, status: 200, json: async () => JSON.parse('<!DOCTYPE html>') })
  const error = await fetchHealth({ fetchImpl: html }).catch(e => e)
  assert.equal(error.kind, FAILURE.INVALID)
})
