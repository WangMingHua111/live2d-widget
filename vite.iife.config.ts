/**
 * Browser (IIFE) build configuration.
 *
 * Output: dist/live2d-widgets.iife.js exposing window.Live2DWidgets
 */
import { defineConfig } from 'vite';
import { banner, copyStaticPlugin, define } from './vite.shared.js';

export default defineConfig({
  define,
  build: {
    target: 'es2017',
    sourcemap: true,
    emptyOutDir: false,
    lib: {
      entry: 'src/browser.ts',
      formats: ['iife'],
      name: 'Live2DWidgets',
      fileName: () => 'live2d-widgets.iife.js',
      cssFileName: 'live2d-widgets',
    },
    rollupOptions: {
      output: {
        banner,
      },
    },
  },
  plugins: [copyStaticPlugin()],
});
