export const MESSAGE_PRIORITY = {
    greeting: 10,
    automatic: 9,
    rule: 8,
    page: 100,
};
export class MessagePresenter {
    constructor(tips) {
        this.tips = tips;
        this.timer = null;
        this.currentPriority = null;
    }
    show(text, options) {
        if (!text)
            return false;
        if (this.currentPriority !== null &&
            options.priority < this.currentPriority) {
            return false;
        }
        this.clearTimer();
        this.currentPriority = options.priority;
        if (options.html) {
            this.tips.innerHTML = text;
        }
        else {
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
    clear() {
        this.clearTimer();
        this.currentPriority = null;
        this.tips.classList.remove('waifu-tips-active');
        this.tips.textContent = '';
    }
    destroy() {
        this.clear();
    }
    clearTimer() {
        if (this.timer !== null) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }
}
