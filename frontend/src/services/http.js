// Appels HTTP des widgets de l'accueil (meteo, prochain evenement).
//
// - Timeout explicite : sans lui, fetch() attend indefiniment (wifi de la tablette
//   qui decroche, serveur fige) et le widget ne se mettrait plus jamais a jour.
// - Aucun echec silencieux : chaque erreur est tracee dans la console avec son
//   contexte (widget, URL, statut, duree, cause) avant d'etre renvoyee au widget.
// - Message clair : l'erreur renvoyee porte un texte en francais lisible a l'ecran.

export const DEFAULT_TIMEOUT_MS = 10000

// Nature de l'echec, pour le journal et pour choisir le message
export const FAILURE = {
  TIMEOUT: 'timeout',
  NETWORK: 'reseau',
  HTTP: 'http',
  INVALID: 'reponse-invalide'
}

export class FetchError extends Error {
  constructor(message, { kind, label, url, status = null, durationMs = null, cause } = {}) {
    super(message, cause ? { cause } : undefined)
    this.name = 'FetchError'
    this.kind = kind
    this.label = label
    this.url = url
    this.status = status
    this.durationMs = durationMs
  }
}

/** Ligne de journal d'un echec : quel widget, quel appel, pourquoi, en combien de temps. */
export function describeFailure(error) {
  const parts = [`[${error.label ?? 'http'}] GET ${error.url ?? '?'} a echoue (${error.kind ?? 'inconnu'})`]
  if (error.status != null) parts.push(`HTTP ${error.status}`)
  if (error.durationMs != null) parts.push(`apres ${error.durationMs} ms`)
  const cause = error.cause?.message ?? error.cause
  if (cause) parts.push(`cause : ${cause}`)
  return parts.join(' - ')
}

function failureMessage(kind, label, status, timeoutMs) {
  switch (kind) {
    case FAILURE.TIMEOUT:
      return `${label} : pas de réponse après ${Math.ceil(timeoutMs / 1000)} s`
    case FAILURE.NETWORK:
      return `${label} : service injoignable`
    case FAILURE.HTTP:
      return `${label} : erreur du service (HTTP ${status})`
    default:
      return `${label} : réponse inattendue du service`
  }
}

/**
 * GET JSON avec timeout. Rejette toujours avec une FetchError (deja tracee dans la
 * console) : jamais de promesse qui reste en attente indefiniment.
 *
 * @param {string} url
 * @param {object} options
 * @param {string} options.label     nom du service, pour le journal et le message
 * @param {number} [options.timeoutMs]
 * @param {Function} [options.fetchImpl]  injectable pour les tests
 */
export async function fetchJson(url, { label = 'http', timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = globalThis.fetch } = {}) {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const started = Date.now()

  const fail = (kind, { status = null, cause } = {}) => {
    const error = new FetchError(failureMessage(kind, label, status, timeoutMs), {
      kind, label, url, status, durationMs: Date.now() - started, cause
    })
    console.error(describeFailure(error))
    return error
  }

  try {
    let response
    try {
      response = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    } catch (cause) {
      // fetch() rejette en TypeError pour un probleme reseau (DNS, CORS, connexion
      // refusee) et en AbortError quand le timeout coupe la requete
      throw fail(timedOut ? FAILURE.TIMEOUT : FAILURE.NETWORK, { cause })
    }
    if (!response.ok) throw fail(FAILURE.HTTP, { status: response.status })
    try {
      // Le corps peut lui aussi rester bloque : il est couvert par le meme timeout
      return await response.json()
    } catch (cause) {
      throw fail(timedOut ? FAILURE.TIMEOUT : FAILURE.INVALID, { status: response.status, cause })
    }
  } finally {
    clearTimeout(timer)
  }
}

/** Erreur de contenu (JSON valide mais pas au format attendu), tracee comme les autres. */
export function invalidResponse(label, url, detail) {
  const error = new FetchError(failureMessage(FAILURE.INVALID, label), {
    kind: FAILURE.INVALID, label, url, cause: new Error(detail)
  })
  console.error(describeFailure(error))
  return error
}
