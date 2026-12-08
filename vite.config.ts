import { defineConfig } from 'vite-plus'

export default defineConfig({
  fmt: {
    singleQuote: true,
    semi: false,
    printWidth: 100,
    ignorePatterns: ['**/dist/**', 'packages/theme/generated/**', 'pnpm-lock.yaml'],
  },
  lint: {
    plugins: ['typescript'],
    ignorePatterns: ['**/dist/**', 'apps/docs/.vitepress/cache/**'],
    rules: {
      'no-console': 'off',
    },
    overrides: [
      {
        files: ['packages/core/src/**'],
        rules: {
          'no-restricted-imports': [
            'error',
            { patterns: [{ group: ['node:*'], message: 'core must stay runtime-agnostic' }] },
          ],
        },
      },
    ],
  },
  test: {
    include: [
      'packages/*/src/**/*.test.ts',
      'packages/*/test/**/*.test.ts',
      'apps/server/test/**/*.test.ts',
      'scripts/**/*.test.ts',
    ],
  },
})
