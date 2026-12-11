import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// https://vite.dev/config/
export default defineConfig({
  base: '/my-job-bundle/',
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
