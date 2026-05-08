import { defineConfig } from 'vitest/config';
import * as path from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['__tests__/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/test/**', 'src/extension.ts'],
    },
  },
  resolve: {
    alias: {
      vscode: path.resolve(__dirname, '__tests__/__mocks__/vscode.ts'),
    },
  },
});
