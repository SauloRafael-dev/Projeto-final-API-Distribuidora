import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    // Definido antes do AppModule ser importado: cada arquivo de teste usa seu próprio banco em memória.
    env: { DB_PATH: ':memory:' },
  },
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
