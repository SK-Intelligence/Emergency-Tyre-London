// ESLint 9 flat config: Next.js core-web-vitals + TypeScript rules (eslint-config-next is still an
// eslintrc preset, so it goes through FlatCompat). Run with `npm run lint` (zero warnings allowed).
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  {
    ignores: ['.next/**', 'node_modules/**', '.omc/**', '.vercel/**', 'coverage/**', 'playwright-report/**', 'test-results/**', 'next-env.d.ts'],
  },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      // `_name` marks a value deliberately left unused (e.g. dropping a key with a rest spread).
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Internal links are plain <a> on purpose, site-wide: full-page navigation with no client
      // router prefetch traffic on phones, identical with JavaScript off, and nothing added to the
      // first-load JS budget (scripts/check-js-budget.ts). This rule targets the pages router.
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
  {
    // Test code only: specs read untyped JSON-LD, Redis replies and browser globals
    // (window.visualViewport, performance entries). Production code keeps the rule.
    files: ['tests/**', 'e2e/**'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
];

export default config;
