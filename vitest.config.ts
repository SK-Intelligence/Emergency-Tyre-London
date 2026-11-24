import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
      // Tests run server code outside the react-server condition; the marker's no-op entry stands in.
      'server-only': fileURLToPath(new URL('node_modules/server-only/empty.js', import.meta.url)),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // `npm run test:coverage` (CI). Server logic only: pages and components are covered by the
    // Playwright suites. lcov feeds the SonarQube job.
    coverage: {
      provider: 'v8',
      include: ['lib/**/*.ts', 'app/api/**/*.ts'],
      reporter: ['text-summary', 'lcov'],
      reportsDirectory: 'coverage',
      // A few points under the measured baseline (Nov 2026: 96% lines, 88% branches) so a change
      // that drops tests fails the gate. Raise them as coverage grows; never lower them silently.
      thresholds: { lines: 93, statements: 93, functions: 93, branches: 85 },
    },
  },
});
