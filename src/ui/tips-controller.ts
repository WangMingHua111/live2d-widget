/**
 * @file Tips configuration driven behaviours: idle messages, selector based
 * hover/click tips, seasonal greetings and browser event messages.
 * @module ui/tips-controller
 */

import { i18n, welcomeMessage, type MessageBubble } from './message-bubble.js';
import type { Tips } from '../domain/types.js';

function randomSelection(obj: string[] | string): string {
  return Array.isArray(obj) ? obj[Math.floor(Math.random() * obj.length)] : obj;
}

/**
 * Registers all window-level listeners defined by the tips configuration.
 * Call `dispose()` to remove them.
 */
export class TipsController {
  private readonly disposers: (() => void)[] = [];
  private idleTimer: ReturnType<typeof setInterval> | null = null;
  private messageTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly tips: Tips,
    private readonly bubble: MessageBubble
  ) {}

  start(): void {
    const tips = this.tips;
    const messageArray = [...(tips.message.default ?? [])];

    // seasonal messages
    for (const { date, text } of tips.seasons ?? []) {
      const now = new Date();
      const after = date.split('-')[0];
      const before = date.split('-')[1] || after;
      if (
        Number(after.split('/')[0]) <= now.getMonth() + 1 &&
        now.getMonth() + 1 <= Number(before.split('/')[0]) &&
        Number(after.split('/')[1]) <= now.getDate() &&
        now.getDate() <= Number(before.split('/')[1])
      ) {
        const selected = randomSelection(text).replace('{year}', String(now.getFullYear()));
        messageArray.push(selected);
      }
    }

    // idle messages
    let userAction = false;
    let userActionTimer: ReturnType<typeof setInterval> | null = null;
    const onUserAction = () => {
      userAction = true;
    };
    window.addEventListener('mousemove', onUserAction);
    window.addEventListener('keydown', onUserAction);
    this.disposers.push(() => {
      window.removeEventListener('mousemove', onUserAction);
      window.removeEventListener('keydown', onUserAction);
    });

    this.idleTimer = setInterval(() => {
      if (userAction) {
        userAction = false;
        if (userActionTimer) {
          clearInterval(userActionTimer);
          userActionTimer = null;
        }
      } else if (!userActionTimer) {
        userActionTimer = setInterval(() => {
          this.bubble.show(messageArray, { timeout: 6000, priority: 9 });
        }, 20000);
        this.messageTimer = userActionTimer;
      }
    }, 1000);

    // selector based tips
    let lastHoverElement: string | null = null;
    const onMouseOver = (event: MouseEvent) => {
      for (const entry of tips.mouseover ?? []) {
        const target = event.target as HTMLElement | null;
        if (!target?.closest(entry.selector)) continue;
        if (lastHoverElement === entry.selector) return;
        lastHoverElement = entry.selector;
        const text = randomSelection(entry.text).replace(
          '{text}',
          target.innerText ?? ''
        );
        this.bubble.show(text, { timeout: 4000, priority: 8 });
        return;
      }
    };
    const onClick = (event: MouseEvent) => {
      for (const entry of tips.click ?? []) {
        const target = event.target as HTMLElement | null;
        if (!target?.closest(entry.selector)) continue;
        const text = randomSelection(entry.text).replace(
          '{text}',
          target.innerText ?? ''
        );
        this.bubble.show(text, { timeout: 4000, priority: 8 });
        return;
      }
    };
    window.addEventListener('mouseover', onMouseOver);
    window.addEventListener('click', onClick);
    this.disposers.push(() => {
      window.removeEventListener('mouseover', onMouseOver);
      window.removeEventListener('click', onClick);
    });

    // devtools console detection
    const devtools = () => {};
    console.log('%c', devtools);
    devtools.toString = () => {
      this.bubble.show(tips.message.console, { timeout: 6000, priority: 9 });
    };

    // copy / visibility
    const onCopy = () => {
      this.bubble.show(tips.message.copy, { timeout: 6000, priority: 9 });
    };
    const onVisibilityChange = () => {
      if (!document.hidden) {
        this.bubble.show(tips.message.visibilitychange, { timeout: 6000, priority: 9 });
      }
    };
    window.addEventListener('copy', onCopy);
    window.addEventListener('visibilitychange', onVisibilityChange);
    this.disposers.push(() => {
      window.removeEventListener('copy', onCopy);
      window.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }

  /** Show the time/referrer based welcome message. */
  showWelcome(): void {
    const tips = this.tips;
    this.bubble.show(
      welcomeMessage(tips.time, tips.message.welcome, tips.message.referrer),
      { timeout: 7000, priority: 11 }
    );
  }

  /** Show the hitokoto-style message with source attribution. */
  showAttributed(message: string, template: string, from: string, creator: string): void {
    this.bubble.show(message, { timeout: 6000, priority: 9 });
    setTimeout(() => {
      this.bubble.show(i18n(template, from, creator), { timeout: 4000, priority: 9 });
    }, 6000);
  }

  dispose(): void {
    for (const dispose of this.disposers) dispose();
    this.disposers.length = 0;
    if (this.idleTimer) clearInterval(this.idleTimer);
    if (this.messageTimer) clearInterval(this.messageTimer);
    this.idleTimer = this.messageTimer = null;
  }
}
