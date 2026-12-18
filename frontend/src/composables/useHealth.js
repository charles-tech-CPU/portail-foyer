import { ref } from 'vue'
import { HEALTH } from '../config.js'
import { fetchHealth } from '../services/health.js'
import { FetchError } from '../services/http.js'
import { usePolling } from './usePolling'

// Etat des applis par id de tuile, vide tant qu'il est inconnu. En cas d'echec on l'oublie :
// mieux vaut aucun indicateur qu'un point vert perime.
export function useHealth() {
  const health = ref({})
  usePolling(async () => {
    try {
      health.value = await fetchHealth()
    } catch (e) {
      // FetchError : deja tracee avec son contexte par services/http.js
      if (!(e instanceof FetchError)) console.error('[etat des applis] echec du rafraichissement', e)
      health.value = {}
    }
  }, HEALTH.refreshMinutes, 'etat des applis')
  return health
}
