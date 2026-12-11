import path from 'node:path';
import { defineConfig } from 'vitest/config';

const source = (pattern: string) => path.resolve(import.meta.dirname, pattern).replaceAll(path.sep, '/');

export default defineConfig({
  // Uncovered shared TypeScript must belong to a Vitest project root.
  root: source('..'),
  cacheDir: source('node_modules/.vite'),
  test: {
    environment: 'node',
    include: ['expo/tests/**/*.test.ts'],
    restoreMocks: true,
    clearMocks: true,
    coverage: {
      provider: 'v8',
      // Keep native reports isolated while measuring shared, unexecuted modules.
      reportsDirectory: source('coverage'),
      include: ['expo/lib/**/*.ts', 'packages/domain/**/*.ts', 'packages/data/**/*.ts', 'packages/features/**/*.ts'],
      exclude: ['expo/lib/types/**'],
      reporter: ['text', 'json-summary'],
      thresholds: {
        statements: 55,
        branches: 57,
        functions: 68,
        lines: 55,
      },
    },
  },
  resolve: {
    alias: {
      '@': source('.'),
    },
  },
});
