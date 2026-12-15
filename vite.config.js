import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    {
      name: 'private-preview-files',
      apply: 'serve',
      configResolved(config) {
        config.server.fs.deny.push('**/tmp/pdfs/**', '**/.test/**')
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
