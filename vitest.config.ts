import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Fuseau fixe pour des tests déterministes sur la conversion UTC → local.
    env: { TZ: 'Europe/Paris' },
    include: ['src/**/*.test.ts'],
  },
})
