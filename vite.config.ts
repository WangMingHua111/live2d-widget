/**
 * ES module build configuration.
 *
 * Output: dist/live2d-widgets.es.js + dist/live2d-widgets.css + dist/*.d.ts
 */
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { banner, copyStaticPlugin, define } from './vite.shared.js';

export default defineConfig({
  define,
  build: {
    target: 'es2017',
    sourcemap: true,
    emptyOutDir: true,
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: () => 'live2d-widgets.es.js',
      cssFileName: 'live2d-widgets',
    },
    rollupOptions: {
      output: {
        banner,
      },
    },
  },
  plugins: [
    dts({
      include: ['src'],
      exclude: ['src/static/**'],
      entryRoot: 'src',
      tsconfigPath: './tsconfig.json',
    }),
    copyStaticPlugin(),
  ],
});
