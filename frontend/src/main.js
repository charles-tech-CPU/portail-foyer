import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

const app = createApp(App)

// Dernier filet : une erreur Vue non rattrapee par un widget est tracee avec son
// contexte (composant, phase) au lieu de passer inapercue
app.config.errorHandler = (error, instance, info) => {
  console.error(`[portail] erreur non rattrapee dans ${instance?.$options?.__name ?? 'un composant'} (${info})`, error)
}

// Promesse rejetee sans .catch (ex: bug dans un rafraichissement) : jamais silencieuse
window.addEventListener('unhandledrejection', event => {
  console.error('[portail] promesse rejetee non traitee', event.reason)
})

app.mount('#app')
