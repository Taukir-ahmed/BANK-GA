import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { geminiVoicePlugin } from './server/geminiVoicePlugin.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), geminiVoicePlugin()],
})
