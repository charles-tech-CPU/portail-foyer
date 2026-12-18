import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    // 5173 a 5177 sont pris par les cinq autres applis
    port: 5178,
    // Backend du portail (etat des applis) ; en prod, c'est nginx qui transmet /api
    proxy: { '/api': 'http://localhost:8090' }
  }
})
