import { afterEach, describe, expect, it } from 'vitest';
import { createShell } from '../src/ui.js';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('createShell', () => {
  it('creates only the minimal widget structure and reveals it on request', () => {
    const shell = createShell(document);
    expect(shell.root.id).toBe('waifu');
    expect(shell.root.classList.contains('waifu-active')).toBe(false);
    expect(shell.tips.id).toBe('waifu-tips');
    expect(shell.canvasHost.id).toBe('waifu-canvas');
    expect(shell.root.querySelector('#waifu-tool')).toBeNull();
    expect(shell.root.querySelector('#waifu-toggle')).toBeNull();

    shell.show();
    expect(shell.root.classList.contains('waifu-active')).toBe(true);

    shell.destroy();
    expect(document.getElementById('waifu')).toBeNull();
  });
});
