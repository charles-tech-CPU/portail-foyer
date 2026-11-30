import { onBeforeUnmount, onMounted, ref } from 'vue'

// Date courante, mise a jour toutes les `seconds` secondes
export function useNow(seconds = 1) {
  const now = ref(new Date())
  let timer
  onMounted(() => {
    timer = setInterval(() => { now.value = new Date() }, seconds * 1000)
  })
  onBeforeUnmount(() => clearInterval(timer))
  return now
}
