import { test, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { guardTask } from './usePolling.js'

afterEach(() => mock.restoreAll())

test('un rafraichissement encore en cours n est pas relance', async () => {
  let calls = 0
  let release
  const run = guardTask(() => { calls++; return new Promise(resolve => { release = resolve }) })
  const first = run()
  await run()
  await run()
  assert.equal(calls, 1)
  release()
  await first
  const second = run()
  release()
  await second
  assert.equal(calls, 2)
})

test('une erreur echappee est tracee et n empeche pas le rafraichissement suivant', async () => {
  const logs = []
  mock.method(console, 'error', (...args) => logs.push(args))
  let calls = 0
  const run = guardTask(async () => { calls++; if (calls === 1) throw new Error('bug') }, 'meteo')
  await run()
  await run()
  assert.equal(calls, 2)
  assert.equal(logs.length, 1)
  assert.match(logs[0][0], /\[meteo\] echec inattendu/)
  assert.equal(logs[0][1].message, 'bug')
})
