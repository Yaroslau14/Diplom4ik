import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' // <-- Добавь эту строку

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // <-- И добавь вызов сюда
  ],
})
