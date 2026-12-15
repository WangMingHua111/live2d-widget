import type { MessageConfig } from './config.js';
import {
  pickWelcomeMessage,
  randomText,
  seasonalMessages,
} from './format.js';
import {
  MESSAGE_PRIORITY,
  type MessagePresenter,
} from './presenter.js';

const IDLE_DELAY = 20000;
const AUTO_INTERVAL = 20000;

export interface MessageSystemEnv {
  window?: Window;
  document?: Document;
  location?: Location;
  now?: () => Date;
  random?: () => number;
}

export class MessageSystem {
  private autoTimer: ReturnType<typeof setTimeout> | null = null;
  private started = false;
  private lastHoverSelector: string | null = null;
  private readonly envWindow: Window;
  private readonly envDocument: Document;
  private readonly envLocation: Location;
  private readonly now: () => Date;
  private readonly random: () => number;
  private readonly cleanups: (() => void)[] = [];

  constructor(
    private readonly presenter: MessagePresenter,
    private readonly config: MessageConfig,
    env: MessageSystemEnv = {},
  ) {
    this.envWindow = env.window ?? window;
    this.envDocument = env.document ?? document;
    this.envLocation = env.location ?? location;
    this.now = env.now ?? (() => new Date());
    this.random = env.random ?? Math.random;
  }

  start(): void {
    if (this.started) return;
    this.started = true;

    this.showWelcome();
    this.scheduleAuto(IDLE_DELAY);
    this.listen(this.envWindow, 'mousemove', () => this.resetIdle());
    this.listen(this.envWindow, 'keydown', () => this.resetIdle());
    this.listen(this.envWindow, 'mouseover', (event) => this.onHover(event));
    this.listen(this.envWindow, 'click', (event) => this.onClick(event));
    this.listen(this.envWindow, 'copy', () => this.showCopy());
    this.listen(this.envDocument, 'visibilitychange', () =>
      this.onVisibilityChange(),
    );
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.clearAutoTimer();
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    this.lastHoverSelector = null;
  }

  private listen(
    target: EventTarget,
    type: string,
    listener: (event: Event) => void,
  ): void {
    target.addEventListener(type, listener);
    this.cleanups.push(() => target.removeEventListener(type, listener));
  }

  private clearAutoTimer(): void {
    if (this.autoTimer !== null) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  }

  private resetIdle(): void {
    if (!this.started) return;
    this.clearAutoTimer();
    this.scheduleAuto(IDLE_DELAY);
  }

  private scheduleAuto(delay: number): void {
    this.clearAutoTimer();
    this.autoTimer = setTimeout(() => {
      this.autoTimer = null;
      this.showAutomatic();
      if (this.started) this.scheduleAuto(AUTO_INTERVAL);
    }, delay);
  }

  private showWelcome(): void {
    const now = this.now();
    const text = pickWelcomeMessage({
      pathname: this.envLocation.pathname,
      hour: now.getHours(),
      title: this.envDocument.title,
      referrer: this.envDocument.referrer,
      hostname: this.envLocation.hostname,
      time: this.config.time,
      welcome: this.config.message?.welcome,
      referrerTemplate: this.config.message?.referrer,
    });
    if (text) {
      this.presenter.show(text, {
        priority: MESSAGE_PRIORITY.greeting,
        duration: 7000,
        html: true,
      });
    }
  }

  private showAutomatic(): void {
    const defaults = this.config.message?.default ?? [];
    const pool = [
      ...defaults,
      ...seasonalMessages(this.config.seasons, this.now(), this.random),
    ];
    if (pool.length === 0) return;
    this.presenter.show(randomText(pool, this.random), {
      priority: MESSAGE_PRIORITY.automatic,
      duration: 6000,
      html: true,
    });
  }

  private targetElement(event: Event): HTMLElement | null {
    const target = event.target;
    const view = this.envDocument.defaultView;
    const ElementCtor = view?.Element ?? globalThis.Element;
    if (!(target instanceof ElementCtor)) return null;
    return target as HTMLElement;
  }

  private elementText(element: HTMLElement): string {
    return (element.innerText ?? element.textContent ?? '').trim();
  }

  private safeClosest(element: HTMLElement, selector: string): Element | null {
    try {
      return element.closest(selector);
    } catch {
      return null;
    }
  }

  private onHover(event: Event): void {
    const rules = this.config.mouseover;
    if (!rules || rules.length === 0) return;
    const target = this.targetElement(event);
    if (!target) return;

    for (const rule of rules) {
      if (!this.safeClosest(target, rule.selector)) continue;
      if (this.lastHoverSelector === rule.selector) return;
      this.lastHoverSelector = rule.selector;
      const text = randomText(rule.text, this.random).replace(
        '{text}',
        this.elementText(target),
      );
      this.presenter.show(text, {
        priority: MESSAGE_PRIORITY.rule,
        duration: 4000,
        html: true,
      });
      return;
    }
    this.lastHoverSelector = null;
  }

  private onClick(event: Event): void {
    const rules = this.config.click;
    if (!rules || rules.length === 0) return;
    const target = this.targetElement(event);
    if (!target) return;

    for (const rule of rules) {
      if (!this.safeClosest(target, rule.selector)) continue;
      const text = randomText(rule.text, this.random).replace(
        '{text}',
        this.elementText(target),
      );
      this.presenter.show(text, {
        priority: MESSAGE_PRIORITY.rule,
        duration: 4000,
        html: true,
      });
      return;
    }
  }

  private showCopy(): void {
    const text = this.config.message?.copy;
    if (text) {
      this.presenter.show(text, {
        priority: MESSAGE_PRIORITY.automatic,
        duration: 6000,
        html: true,
      });
    }
  }

  private onVisibilityChange(): void {
    if (this.envDocument.hidden) return;
    const text = this.config.message?.visibilitychange;
    if (text) {
      this.presenter.show(text, {
        priority: MESSAGE_PRIORITY.automatic,
        duration: 6000,
        html: true,
      });
    }
  }
}
