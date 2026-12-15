import type { MessageConfig } from './config.js';
import { type MessagePresenter } from './presenter.js';
export interface MessageSystemEnv {
    window?: Window;
    document?: Document;
    location?: Location;
    now?: () => Date;
    random?: () => number;
}
export declare class MessageSystem {
    private readonly presenter;
    private readonly config;
    private autoTimer;
    private started;
    private lastHoverSelector;
    private readonly envWindow;
    private readonly envDocument;
    private readonly envLocation;
    private readonly now;
    private readonly random;
    private readonly cleanups;
    constructor(presenter: MessagePresenter, config: MessageConfig, env?: MessageSystemEnv);
    start(): void;
    stop(): void;
    private listen;
    private clearAutoTimer;
    private resetIdle;
    private scheduleAuto;
    private showWelcome;
    private showAutomatic;
    private targetElement;
    private elementText;
    private safeClosest;
    private onHover;
    private onClick;
    private showCopy;
    private onVisibilityChange;
}
