/**
 * Shared helpers for the Vite build configurations.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { join } from 'path';
import { readFileSync } from 'fs';
import type { Plugin } from 'vite';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

export const banner = `/*!
 * Live2D Widget v${pkg.version}
 * https://github.com/stevenjoezhang/live2d-widget
 */`;

export const define = {
  __WIDGET_VERSION__: JSON.stringify(pkg.version),
};

/**
 * Copies hand-maintained files (autoload.js, waifu-tips.json, Cubism core
 * scripts) from src/static into dist after each build.
 */
export function copyStaticPlugin(): Plugin {
  return {
    name: 'copy-static-assets',
    apply: 'build',
    writeBundle() {
      const srcDir = join(process.cwd(), 'src', 'static');
      const outDir = join(process.cwd(), 'dist');
      if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
      for (const file of readdirSync(srcDir)) {
        copyFileSync(join(srcDir, file), join(outDir, file));
      }
    },
  };
}
