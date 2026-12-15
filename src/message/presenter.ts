export const MESSAGE_PRIORITY = {
  greeting: 10,
  automatic: 9,
  rule: 8,
  page: 100,
} as const;

export interface PresentMessageOptions {
  priority: number;
  duration?: number;
  html?: boolean;
}

export class MessagePresenter {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private currentPriority: number | null = null;

  constructor(private readonly tips: HTMLElement) {}

  show(text: string, options: PresentMessageOptions): boolean {
    if (!text) return false;
    if (
      this.currentPriority !== null &&
      options.priority < this.currentPriority
    ) {
      return false;
    }

    this.clearTimer();
    this.currentPriority = options.priority;
    if (options.html) {
      this.tips.innerHTML = text;
    } else {
      this.tips.textContent = text;
    }
    this.tips.classList.add('waifu-tips-active');

    const duration = options.duration ?? 4000;
    if (duration > 0) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.currentPriority = null;
        this.tips.classList.remove('waifu-tips-active');
      }, duration);
    }
    return true;
  }

  clear(): void {
    this.clearTimer();
    this.currentPriority = null;
    this.tips.classList.remove('waifu-tips-active');
    this.tips.textContent = '';
  }

  destroy(): void {
    this.clear();
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
