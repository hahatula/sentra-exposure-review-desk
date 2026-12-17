import { defineConfig } from 'vite'
export default defineConfig({
  server: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:8100' } },
  build: {
    rolldownOptions: {
      onwarn(warning, warn) {
        // This is a client-only app. React Server Components directives are redundant.
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning)
      },
    },
  },
})
