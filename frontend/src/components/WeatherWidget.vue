<template>
  <!-- Rien tant que la premiere reponse n'est pas arrivee (au plus WEATHER.timeoutMs) ;
       en cas d'erreur on garde la derniere meteo connue, attenuee -->
  <div v-if="weather" class="weather" :class="{ stale }" aria-label="Météo à Lormont" :title="stale ? `${error} - dernière mise à jour à ${updatedAt}` : null">
    <div class="current">
      <span class="icon" aria-hidden="true">{{ weather.current.icon }}</span>
      <span class="temp">{{ weather.current.temperature }}°</span>
      <span class="label">{{ weather.current.label }}</span>
    </div>
    <ol class="hours">
      <li v-for="h in weather.hours" :key="h.hour">
        <span class="hour">{{ h.hour }}h</span>
        <span class="icon" aria-hidden="true">{{ h.icon }}</span>
        <span class="temp">{{ h.temperature }}°</span>
        <span v-if="h.rain >= 30" class="rain">{{ h.rain }} %</span>
      </li>
    </ol>
  </div>
  <!-- Jamais reussi a charger : message clair plutot qu'un vide -->
  <div v-else-if="error" class="weather weather-error" role="status" :title="error">
    <span class="icon" aria-hidden="true">🌡️</span>
    <span class="label">Météo indisponible</span>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { WEATHER } from '../config.js'
import { usePolling } from '../composables/usePolling'
import { FetchError } from '../services/http.js'
import { fetchWeather } from '../services/weather.js'

const weather = ref(null)
// Message de la derniere erreur (null si le dernier appel a reussi)
const error = ref(null)
const updatedAt = ref(null)
// Derniere mise a jour ratee : meteo affichee attenuee (elle peut dater)
const stale = computed(() => error.value !== null)

const HM = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

usePolling(async () => {
  try {
    weather.value = await fetchWeather()
    error.value = null
    updatedAt.value = HM.format(new Date())
  } catch (e) {
    // FetchError : deja tracee avec son contexte par services/http.js
    if (!(e instanceof FetchError)) console.error('[meteo] echec du rafraichissement', e)
    error.value = e.message || 'Météo : erreur inconnue'
  }
}, WEATHER.refreshMinutes, 'meteo')
</script>

<style scoped>
.weather {
  display: flex;
  align-items: center;
  gap: clamp(14px, 2.2vw, 30px);
  min-width: 0;
}
/* Sur les enfants : l'opacite du mode nuit, posee sur .weather, s'y ajoute */
.weather.stale > * {
  opacity: 0.5;
}
.weather-error {
  gap: 10px;
  color: var(--text-muted);
}
.weather-error .icon {
  font-size: clamp(1.4rem, 3.4vh, 2rem);
  opacity: 0.6;
}
.weather-error .label {
  font-size: clamp(0.95rem, 2vh, 1.2rem);
  font-weight: 500;
}
.current {
  display: flex;
  align-items: center;
  gap: 10px;
}
.current .icon {
  font-size: clamp(2rem, 5vh, 3.2rem);
  line-height: 1;
}
.current .temp {
  font-size: clamp(2rem, 5vh, 3.2rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.current .label {
  max-width: 9em;
  font-size: clamp(0.95rem, 2vh, 1.2rem);
  font-weight: 500;
  line-height: 1.15;
  color: var(--text-muted);
}
.hours {
  display: flex;
  gap: clamp(8px, 1.4vw, 18px);
  margin: 0;
  padding: 0 0 0 clamp(14px, 2.2vw, 30px);
  border-left: 1px solid var(--border);
  list-style: none;
}
.hours li {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-width: 3.2em;
}
.hours .hour {
  font-size: clamp(0.8rem, 1.7vh, 1rem);
  color: var(--text-muted);
}
.hours .icon {
  font-size: clamp(1.2rem, 2.8vh, 1.7rem);
  line-height: 1.1;
}
.hours .temp {
  font-size: clamp(0.95rem, 2vh, 1.2rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.hours .rain {
  font-size: clamp(0.7rem, 1.5vh, 0.85rem);
  color: #60a5fa;
}
/* Pas assez de place a cote de l'heure : meteo actuelle seulement */
@media (max-width: 1100px) {
  .current .label {
    display: none;
  }
}
@media (max-width: 900px) {
  .hours {
    display: none;
  }
}
</style>
