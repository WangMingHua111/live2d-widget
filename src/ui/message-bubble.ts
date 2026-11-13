/**
 * @file Speech bubble above the model (priority-aware message display).
 * @module ui/message-bubble
 */

export interface MessageOptions {
  /** Display duration in milliseconds (default 4000). */
  timeout?: number;
  /** Priority; higher priority messages override lower ones (default 8). */
  priority?: number;
  /** Whether a same-priority message may override the current one (default true). */
  override?: boolean;
  /** Show the message without the fade-in animation class. */
  silent?: boolean;
}

function randomSelection(obj: string[] | string): string {
  return Array.isArray(obj) ? obj[Math.floor(Math.random() * obj.length)] : obj;
}

/**
 * Instance-scoped replacement of the former global `showMessage` function.
 */
export class MessageBubble {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private currentPriority = 0;

  constructor(
    private readonly element: HTMLElement,
    private readonly events?: { emit(event: 'messageShown', payload: { text: string }): void }
  ) {}

  /**
   * Display a message when its priority allows it.
   * @param text - Message text or list of texts (randomly selected).
   */
  show(text: string | string[], options: MessageOptions = {}): void {
    const { timeout = 4000, priority = 8, override = true } = options;
    if (
      !text ||
      (override && this.currentPriority > priority) ||
      (!override && this.currentPriority >= priority)
    ) {
      return;
    }

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const selected = randomSelection(text);
    this.currentPriority = priority;
    this.element.innerHTML = selected;
    this.element.classList.add('waifu-tips-active');
    this.events?.emit('messageShown', { text: selected });

    this.timer = setTimeout(() => {
      this.currentPriority = 0;
      this.element.classList.remove('waifu-tips-active');
      this.timer = null;
    }, timeout);
  }

  /** Hide the current message immediately. */
  clear(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.currentPriority = 0;
    this.element.classList.remove('waifu-tips-active');
  }
}

/**
 * Build the welcome message based on time of day and referrer.
 */
export function welcomeMessage(
  time: { hour: string; text: string }[],
  welcomeTemplate?: string,
  referrerTemplate?: string
): string {
  if (location.pathname === '/') {
    for (const { hour, text } of time ?? []) {
      const now = new Date();
      const after = hour.split('-')[0];
      const before = hour.split('-')[1] || after;
      if (Number(after) <= now.getHours() && now.getHours() <= Number(before)) {
        return text;
      }
    }
  }
  if (!welcomeTemplate) return '';
  const text = i18n(welcomeTemplate, document.title);
  if (document.referrer === '' || !referrerTemplate) return text;

  const referrer = new URL(document.referrer);
  if (location.hostname === referrer.hostname) return text;
  return `${i18n(referrerTemplate, referrer.hostname)}<br>${text}`;
}

/**
 * Replace $1..$n placeholders in a template.
 */
export function i18n(template: string, ...args: string[]): string {
  return template.replace(/\$(\d+)/g, (_, idx) => {
    const i = parseInt(idx, 10) - 1;
    return args[i] ?? '';
  });
}
