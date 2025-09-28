import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['lib/lambdas/**/handler.ts'],
  format: ['cjs'],
  target: 'node20',
  sourcemap: false,
  minify: false,
  clean: false,
  dts: false,
  splitting: false,
  external: ['@aws-sdk/*', 'async_hooks'],
  outDir: 'dist',
  platform: 'node',
  esbuildOptions(options) {
    options.entryNames = '[dir]/[name]';
    options.platform = 'node';
  },
});