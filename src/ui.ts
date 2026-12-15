export interface WidgetShell {
  root: HTMLDivElement;
  tips: HTMLDivElement;
  canvasHost: HTMLDivElement;
  show(): void;
  destroy(): void;
}

export function createShell(doc: Document = document): WidgetShell {
  const root = doc.createElement('div');
  root.id = 'waifu';

  const tips = doc.createElement('div');
  tips.id = 'waifu-tips';
  tips.setAttribute('role', 'status');
  tips.setAttribute('aria-live', 'polite');

  const canvasHost = doc.createElement('div');
  canvasHost.id = 'waifu-canvas';

  root.append(tips, canvasHost);
  doc.body.appendChild(root);

  return {
    root,
    tips,
    canvasHost,
    show() {
      root.classList.add('waifu-active');
    },
    destroy() {
      root.remove();
    },
  };
}
