import { rmSync } from 'node:fs';

for (const target of ['build', 'dist/chunk', 'dist/waifu-tips.js', 'dist/waifu-tips.js.map']) {
  rmSync(target, { recursive: true, force: true });
}
