import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      include: ['src/**/*.{ts,tsx,js,mjs,cjs}'],
      exclude: ['src/**/*.d.ts'],
      reporter: ['text', 'lcov'],
    },
  },
});
