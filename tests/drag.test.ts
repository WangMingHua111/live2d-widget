import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { registerDrag } from '../src/drag.js';

let root: HTMLDivElement;
let tips: HTMLDivElement;
let canvas: HTMLCanvasElement;
let cleanup: (() => void) | null = null;

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
}

beforeEach(() => {
  document.body.innerHTML = '';
  root = document.createElement('div');
  tips = document.createElement('div');
  canvas = document.createElement('canvas');
  root.append(tips, canvas);
  document.body.appendChild(root);
  Object.defineProperty(root, 'offsetWidth', { value: 200, configurable: true });
  Object.defineProperty(root, 'offsetHeight', { value: 200, configurable: true });
  root.getBoundingClientRect = () =>
    ({
      left: parseFloat(root.style.left) || 100,
      top: parseFloat(root.style.top) || 100,
      width: 200,
      height: 200,
      right: 0,
      bottom: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  setViewport(800, 600);
  root.style.right = '0';
  root.style.bottom = '0';
});

afterEach(() => {
  cleanup?.();
  cleanup = null;
});

function pointer(type: string, init: MouseEventInit = {}) {
  return new MouseEvent(type, { bubbles: true, button: 0, ...init });
}

describe('registerDrag', () => {
  it('moves the widget when dragging from the canvas handle', () => {
    cleanup = registerDrag(root, { handle: () => canvas });
    canvas.dispatchEvent(pointer('pointerdown', { clientX: 150, clientY: 160 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 450, clientY: 300 }));

    expect(root.style.left).toBe('400px');
    expect(root.style.top).toBe('240px');
    expect(root.style.right).toBe('auto');
    expect(root.style.bottom).toBe('auto');
  });

  it('ignores pointerdowns outside the handle and non-primary buttons', () => {
    cleanup = registerDrag(root, { handle: () => canvas });
    tips.dispatchEvent(pointer('pointerdown', { clientX: 150, clientY: 150 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 300, clientY: 300 }));
    expect(root.style.left).toBe('');

    canvas.dispatchEvent(pointer('pointerdown', { button: 2, clientX: 150, clientY: 150 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 300, clientY: 300 }));
    expect(root.style.left).toBe('');
  });

  it('clamps the widget inside the viewport and after a window resize', () => {
    cleanup = registerDrag(root, { handle: () => canvas });
    canvas.dispatchEvent(pointer('pointerdown', { clientX: 120, clientY: 120 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 1000, clientY: 1000 }));
    expect(root.style.left).toBe('600px');
    expect(root.style.top).toBe('400px');

    window.dispatchEvent(pointer('pointermove', { clientX: -500, clientY: -500 }));
    expect(root.style.left).toBe('0px');
    expect(root.style.top).toBe('0px');

    window.dispatchEvent(pointer('pointermove', { clientX: 500, clientY: 300 }));
    setViewport(500, 300);
    window.dispatchEvent(new Event('resize'));
    expect(root.style.left).toBe('300px');
    expect(root.style.top).toBe('100px');
  });

  it('stops dragging after pointerup and removes all listeners on cleanup', () => {
    cleanup = registerDrag(root, { handle: () => canvas });
    canvas.dispatchEvent(pointer('pointerdown', { clientX: 150, clientY: 150 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 250, clientY: 250 }));
    window.dispatchEvent(pointer('pointerup'));
    window.dispatchEvent(pointer('pointermove', { clientX: 350, clientY: 350 }));
    expect(root.style.left).toBe('200px');
    expect(root.style.top).toBe('200px');

    cleanup();
    cleanup = null;
    canvas.dispatchEvent(pointer('pointerdown', { clientX: 150, clientY: 150 }));
    window.dispatchEvent(pointer('pointermove', { clientX: 400, clientY: 400 }));
    expect(root.style.left).toBe('200px');
  });
});
