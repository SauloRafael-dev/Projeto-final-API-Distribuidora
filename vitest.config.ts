import { defineConfig } from 'vitest/config';

// Testes unitários: os services são instanciados manualmente com repositórios
// em memória, então não dependem dos metadados de decorators (sem SWC).
export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/unit/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      reporter: ['text', 'html'],
    },
  },
});
