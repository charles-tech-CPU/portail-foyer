<template>
  <!-- Calque transparent au-dessus de la page la nuit : le premier toucher rallume
       l'ecran au lieu d'ouvrir la tuile qui se trouve dessous -->
  <div
    v-if="dimmed || swallowing"
    class="night-catcher"
    aria-label="Toucher pour rallumer l'écran"
    @pointerdown.prevent="onCatcherDown"
    @pointerup="onCatcherUp"
    @pointercancel="onCatcherUp"
  ></div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { NIGHT } from '../config'
import { useNow } from '../composables/useNow'

const now = useNow(15)
const awakeUntil = ref(0)
// Le calque reste un instant apres le reveil : il absorbe le "click" qui suit le
// toucher, sinon la tuile sous le doigt s'ouvrirait
const swallowing = ref(false)

// Plage qui passe minuit (22h -> 7h) ou non (ex: 13h -> 15h)
function isNightHour(hour) {
  return NIGHT.startHour > NIGHT.endHour
    ? hour >= NIGHT.startHour || hour < NIGHT.endHour
    : hour >= NIGHT.startHour && hour < NIGHT.endHour
}

const night = computed(() => isNightHour(now.value.getHours()))
const dimmed = computed(() => night.value && now.value.getTime() >= awakeUntil.value)

function wake() {
  awakeUntil.value = Date.now() + NIGHT.wakeSeconds * 1000
  now.value = new Date()
}

function onCatcherDown() {
  swallowing.value = true
  wake()
}
function onCatcherUp() {
  setTimeout(() => { swallowing.value = false }, 400)
}

// Ecran rallume : chaque toucher repousse le retour a l'obscurite
function onActivity() {
  if (night.value && !dimmed.value) wake()
}
let timer
watch(awakeUntil, until => {
  clearTimeout(timer)
  timer = setTimeout(() => { now.value = new Date() }, until - Date.now() + 50)
})

watch(dimmed, value => {
  document.documentElement.classList.toggle('night', value)
}, { immediate: true })

onMounted(() => window.addEventListener('pointerdown', onActivity))
onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('pointerdown', onActivity)
  document.documentElement.classList.remove('night')
})
</script>

<style scoped>
.night-catcher {
  position: fixed;
  inset: 0;
  z-index: 100;
  cursor: pointer;
}
</style>
