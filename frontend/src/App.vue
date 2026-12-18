<template>
  <div class="portal">
    <ClockHeader>
      <WidgetBoundary name="meteo">
        <WeatherWidget />
      </WidgetBoundary>
    </ClockHeader>

    <main class="tiles">
      <AppTile
        v-for="app in APPS"
        :key="app.id"
        :label="app.label"
        :description="app.description"
        :url="app.url"
        :size="app.size"
        :icon="app.icon"
        :color="app.color"
        :status="health[app.id]"
      >
        <template v-if="app.id === 'calendrier'" #detail>
          <WidgetBoundary name="calendrier">
            <NextEvent :fallback="app.description" />
            <template #fallback>
              <span class="description">{{ app.description }}</span>
            </template>
          </WidgetBoundary>
        </template>
      </AppTile>
      <AppTile
        v-for="soon in COMING_SOON"
        :key="soon.id"
        :label="soon.label"
        :icon="soon.icon"
        coming-soon
      />
    </main>

    <NightMode />
  </div>
</template>

<script setup>
import { useHealth } from './composables/useHealth'
import { APPS, COMING_SOON } from './config'
import AppTile from './components/AppTile.vue'
import ClockHeader from './components/ClockHeader.vue'
import NextEvent from './components/NextEvent.vue'
import NightMode from './components/NightMode.vue'
import WeatherWidget from './components/WeatherWidget.vue'
import WidgetBoundary from './components/WidgetBoundary.vue'

const health = useHealth()
</script>

<style scoped>
/* Toute la hauteur de l'ecran, sans scroll en paysage : l'en-tete prend sa taille,
   la grille de tuiles se partage le reste. */
.portal {
  display: flex;
  flex-direction: column;
  gap: clamp(14px, 2.6vh, 28px);
  height: 100dvh;
  padding: clamp(16px, 3vh, 36px) clamp(16px, 3vw, 44px);
}

/* 12 colonnes : 2 grandes tuiles (6 + 6), deux rangees de 3 petites (4 + 4 + 4), puis la 7e
   petite et les 3 reservees (3 x 4). Les grandes tuiles ont la rangee la plus haute, la derniere
   la plus basse. */
.tiles {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  grid-template-rows: 1.45fr 1fr 1fr auto;
  gap: clamp(12px, 2vh, 24px);
}
.tiles > :deep(.tile-large) {
  grid-column: span 6;
}
.tiles > :deep(.tile-small) {
  grid-column: span 4;
}
.tiles > :deep(.tile-soon),
.tiles > :deep(.tile-small:has(+ .tile-soon)) {
  grid-column: span 3;
  padding-block: 12px;
}
/* Tuile plus etroite que les autres petites : pas de fleche, marges reduites */
.tiles > :deep(.tile-small:has(+ .tile-soon)) {
  gap: 14px;
  padding-inline: 18px;
}
.tiles > :deep(.tile-small:has(+ .tile-soon) .arrow) {
  display: none;
}

/* Tablette en portrait : toujours sans scroll, les grandes tuiles sur toute la largeur */
@media (orientation: portrait) {
  .tiles {
    grid-template-rows: 1fr 1fr repeat(4, auto);
  }
  .tiles > :deep(.tile-small) {
    padding-block: 14px;
  }
  .tiles > :deep(.tile-large) {
    grid-column: span 12;
  }
  .tiles > :deep(.tile-soon),
  .tiles > :deep(.tile-small:has(+ .tile-soon)) {
    grid-column: span 6;
  }
}

/* Telephone : deux colonnes et defilement autorise */
@media (max-width: 600px) {
  .portal {
    height: auto;
    min-height: 100dvh;
  }
  .tiles {
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: none;
    grid-auto-rows: minmax(130px, auto);
  }
  .tiles > :deep(.tile-large),
  .tiles > :deep(.tile-small),
  .tiles > :deep(.tile-small:has(+ .tile-soon)) {
    grid-column: span 2;
  }
  .tiles > :deep(.tile-large) {
    min-height: 180px;
  }
  .tiles > :deep(.tile-soon) {
    grid-column: span 1;
  }
}
</style>
