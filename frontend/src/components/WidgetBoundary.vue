<template>
  <!-- Widget en panne (erreur au rendu ou dans un watcher) : on affiche le contenu de
       repli a sa place, le reste de la page continue de fonctionner -->
  <slot v-if="failed" name="fallback" />
  <slot v-else />
</template>

<script setup>
import { onErrorCaptured, ref } from 'vue'

const props = defineProps({
  // nom du widget, pour le journal
  name: { type: String, required: true }
})

const failed = ref(false)

onErrorCaptured((error, instance, info) => {
  console.error(`[${props.name}] le widget a plante (${info}), affichage de repli`, error)
  failed.value = true
  // false : l'erreur s'arrete ici, elle ne remonte pas jusqu'a l'application
  return false
})
</script>
