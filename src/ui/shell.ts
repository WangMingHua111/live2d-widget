/**
 * @file DOM skeleton of the widget (mount / show / hide / destroy).
 * @module ui/shell
 */

const fa_child = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512"><!--! Font Awesome Free 6.7.2 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free (Icons: CC BY 4.0, Fonts: SIL OFL 1.1, Code: MIT License) Copyright 2024 Fonticons, Inc. --><path d="M96 64a64 64 0 1 1 128 0A64 64 0 1 1 96 64zm48 320l0 96c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-192.2L59.1 321c-14.4 9.4-33.8 5.2-43.1-10S-4.5 287 4.9 278l39.9-63.3C69.7 176 113.2 160 160 160s90.3 16 115.2 54.7L315.1 287c9.4 15.2 4.9 34.7-10 44.1s-34.7 4.9-44.1-10L240 287.8 240 480c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-96-32 0z"/></svg>';

export interface ShellElements {
  root: HTMLElement;
  tips: HTMLElement;
  canvasWrap: HTMLElement;
  canvas: HTMLCanvasElement;
  toggle: HTMLElement | null;
}

/**
 * Owns every DOM node created by the widget.
 */
export class WidgetShell {
  private elements: ShellElements | null = null;
  private toggleEl: HTMLElement | null = null;

  /**
   * Mount the widget skeleton (without the toggle button).
   */
  mount(): ShellElements {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="waifu">
         <div id="waifu-tips"></div>
         <div id="waifu-canvas">
           <canvas id="live2d" width="800" height="800"></canvas>
         </div>
       </div>`
    );
    this.elements = {
      root: document.getElementById('waifu')!,
      tips: document.getElementById('waifu-tips')!,
      canvasWrap: document.getElementById('waifu-canvas')!,
      canvas: document.getElementById('live2d') as HTMLCanvasElement,
      toggle: this.toggleEl,
    };
    return this.elements;
  }

  /**
   * Mount the toggle button used to bring the widget back after hiding.
   */
  mountToggle(onClick: () => void): HTMLElement {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="waifu-toggle">${fa_child}</div>`
    );
    const toggle = document.getElementById('waifu-toggle')!;
    toggle.addEventListener('click', onClick);
    this.toggleEl = toggle;
    if (this.elements) {
      this.elements.toggle = toggle;
    }
    return toggle;
  }

  get(): ShellElements | null {
    return this.elements;
  }

  /** Slide the widget in. */
  activate(): void {
    this.elements?.root.classList.add('waifu-active');
  }

  /**
   * Slide the widget out; when animated, keep it visible for the goodbye
   * message before setting display:none.
   */
  hide(animated = true): void {
    const root = this.elements?.root;
    if (!root) return;
    root.classList.remove('waifu-active');
    if (animated) {
      setTimeout(() => root.classList.add('waifu-hidden'), 3000);
    } else {
      root.classList.add('waifu-hidden');
    }
  }

  show(): void {
    const root = this.elements?.root;
    if (!root) return;
    root.classList.remove('waifu-hidden');
    setTimeout(() => root.classList.add('waifu-active'), 0);
  }

  showToggle(): void {
    this.toggleEl?.classList.add('waifu-toggle-active');
  }

  hideToggle(): void {
    this.toggleEl?.classList.remove('waifu-toggle-active');
  }

  destroy(): void {
    this.elements?.root?.remove();
    this.toggleEl?.remove();
    this.elements = null;
    this.toggleEl = null;
  }
}
