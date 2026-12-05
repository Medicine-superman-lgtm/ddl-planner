import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base: './' 让打包产物可被任意静态路径 / 直接双击打开，方便比赛部署
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
})