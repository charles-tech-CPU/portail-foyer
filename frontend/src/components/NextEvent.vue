<template>
  <!-- Erreur ou API pas encore repondu : on retombe sur la description de la tuile -->
  <span v-if="state === 'ready'" class="next-event">
    <template v-if="next">
      <span class="when">{{ when }}</span>
      <span class="what">
        <span class="dot" :style="{ background: next.color || 'var(--accent)' }" aria-hidden="true"></span>
        <span v-if="next.icon" aria-hidden="true">{{ next.icon }}</span>
        <span class="title">{{ next.title }}</span>
      </span>
    </template>
    <span v-else class="when">Rien de prévu ces {{ CALENDAR.lookaheadDays }} prochains jours</span>
  </span>
  <span v-else class="description">{{ fallback }}</span>
</template>

<script setup>
import { computed, ref } from 'vue'
import { CALENDAR } from '../config'
import { useNow } from '../composables/useNow'
import { usePolling } from '../composables/usePolling'
import { fetchOccurrences, isoDate, pickNext } from '../services/calendar'

defineProps({
  fallback: { type: String, default: null }
})

const occurrences = ref([])
const state = ref('loading')
// Toutes les 30 s : un evenement termine disparait sans attendre le prochain appel
const now = useNow(30)

usePolling(async () => {
  const from = new Date()
  const to = new Date()
  to.setDate(to.getDate() + CALENDAR.lookaheadDays)
  try {
    occurrences.value = await fetchOccurrences(from, to)
    state.value = 'ready'
  } catch (error) {
    console.warn('[calendrier]', error)
    // Deja charge une fois : on garde la liste connue plutot que de tout masquer
    if (state.value !== 'ready') state.value = 'error'
  }
}, CALENDAR.refreshMinutes)

const next = computed(() => pickNext(occurrences.value, now.value))

const DAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

function dayLabel(iso, today) {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)
  if (iso === isoDate(today)) return "Aujourd'hui"
  if (iso === isoDate(tomorrow)) return 'Demain'
  const text = DAY.format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const when = computed(() => {
  const o = next.value
  const day = dayLabel(o.date, now.value)
  if (o.allDay || !o.startTime) return day
  const time = o.startTime.slice(0, 5).replace(':', 'h')
  const nowHm = now.value.toTimeString().slice(0, 5)
  if (o.date === isoDate(now.value) && o.startTime.slice(0, 5) <= nowHm) return 'En cours'
  return `${day} · ${time}`
})
</script>

<style scoped>
.next-event {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.when {
  font-size: clamp(0.95rem, 2.4vh, 1.4rem);
  font-weight: 600;
  color: var(--accent);
}
.what {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  font-size: clamp(1.05rem, 2.8vh, 1.6rem);
  font-weight: 600;
}
.dot {
  flex-shrink: 0;
  width: 0.6em;
  height: 0.6em;
  border-radius: 50%;
}
.title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.description {
  font-size: clamp(1.05rem, 2.8vh, 1.6rem);
  color: var(--text-muted);
}
</style>
