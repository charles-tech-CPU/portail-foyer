import { onBeforeUnmount, onMounted } from 'vue'

// Appelle task() au montage puis toutes les `minutes`, et des que la page redevient
// visible (tablette sortie de veille) pour ne pas afficher de donnees perimees.
export function usePolling(task, minutes) {
  let timer
  const onVisible = () => {
    if (document.visibilityState === 'visible') task()
  }
  onMounted(() => {
    task()
    timer = setInterval(task, minutes * 60 * 1000)
    document.addEventListener('visibilitychange', onVisible)
  })
  onBeforeUnmount(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
  })
}
