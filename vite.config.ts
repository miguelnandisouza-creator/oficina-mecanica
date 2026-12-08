// Configuração do Vite: o "motor" que roda o projeto em desenvolvimento
// e gera a versão final (build).
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // host: true permite abrir no celular pela rede Wi-Fi (útil para o mecânico)
    host: true,
    port: 5173,
  },
  build: {
    chunkSizeWarningLimit: 2000,
  },
})
