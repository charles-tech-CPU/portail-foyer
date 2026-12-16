import { onBeforeUnmount, onMounted } from 'vue'

/**
 * Enveloppe task() pour le rafraichissement periodique :
 * - un seul appel a la fois : si le precedent n'a pas fini (reseau lent), le tick
 *   suivant est ignore au lieu d'empiler des requetes ;
 * - une erreur qui s'echapperait de task() est tracee avec son contexte, jamais
 *   perdue en "unhandled rejection", et n'arrete pas les rafraichissements suivants.
 * Exportee a part pour etre testable sans Vue.
 */
export function guardTask(task, label = 'rafraichissement') {
  let running = false
  return async () => {
    if (running) return
    running = true
    try {
      await task()
    } catch (error) {
      console.error(`[${label}] echec inattendu du rafraichissement`, error)
    } finally {
      running = false
    }
  }
}

// Appelle task() au montage puis toutes les `minutes`, et des que la page redevient
// visible (tablette sortie de veille) pour ne pas afficher de donnees perimees.
export function usePolling(task, minutes, label) {
  const run = guardTask(task, label)
  let timer
  const onVisible = () => {
    if (document.visibilityState === 'visible') run()
  }
  onMounted(() => {
    run()
    timer = setInterval(run, minutes * 60 * 1000)
    document.addEventListener('visibilitychange', onVisible)
  })
  onBeforeUnmount(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
  })
}
