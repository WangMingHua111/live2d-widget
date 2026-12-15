import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessagePresenter, MESSAGE_PRIORITY } from '../src/message/presenter.js';
import { MessageSystem } from '../src/message/system.js';
import type { MessageConfig } from '../src/message/config.js';

function createSystem(config: MessageConfig, now = new Date(2026, 5, 15, 10, 0, 0)) {
  document.body.innerHTML = '<div id="waifu-tips"></div><button id="action">Save <span>now</span></button>';
  const tips = document.getElementById('waifu-tips')!;
  const presenter = new MessagePresenter(tips);
  const system = new MessageSystem(presenter, config, {
    document,
    window,
    location: { pathname: '/', hostname: 'example.com' } as Location,
    now: () => now,
    random: () => 0,
  });
  return { tips, presenter, system };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('MessageSystem welcome', () => {
  it('shows the time greeting once on start', () => {
    const { tips, system } = createSystem({
      message: { welcome: 'Welcome to $1' },
      time: [{ hour: '8-12', text: 'Good morning' }],
    });
    system.start();
    expect(tips.textContent).toBe('Good morning');
    expect(tips.classList.contains('waifu-tips-active')).toBe(true);
    system.stop();
  });

  it('shows the cross-site referrer greeting using document title', () => {
    document.title = 'My Page';
    Object.defineProperty(document, 'referrer', {
      value: 'https://other.test/post',
      configurable: true,
    });
    const { tips, system } = createSystem({
      message: { welcome: 'Welcome to $1', referrer: 'From $1' },
    });
    system.start();
    expect(tips.innerHTML).toBe('From other.test<br>Welcome to My Page');
    system.stop();
    Object.defineProperty(document, 'referrer', { value: '', configurable: true });
  });
});

describe('MessageSystem rules', () => {
  it('shows idle messages after twenty seconds and repeats while idle', () => {
    const { tips, system } = createSystem({
      message: { default: ['auto one', 'auto two'] },
    });
    system.start();
    vi.advanceTimersByTime(19_999);
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(tips.textContent).toBe('auto one');
    vi.advanceTimersByTime(6000);
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);

    vi.advanceTimersByTime(14_000);
    expect(tips.textContent).toBe('auto one');
    system.stop();
  });

  it('includes current seasonal messages in idle messages', () => {
    const { tips, system } = createSystem({
      seasons: [{ date: '6/1-6/30', text: 'summer {year}' }],
    });
    system.start();
    vi.advanceTimersByTime(20_000);
    expect(tips.textContent).toBe('summer 2026');
    system.stop();
  });

  it('resets the idle delay on user activity', () => {
    const { tips, system } = createSystem({
      message: { default: ['auto'] },
    });
    system.start();
    vi.advanceTimersByTime(15_000);
    window.dispatchEvent(new Event('mousemove'));
    vi.advanceTimersByTime(19_999);
    expect(tips.textContent).toBe('');
    vi.advanceTimersByTime(1);
    expect(tips.textContent).toBe('auto');
    system.stop();
  });

  it('shows hover messages with {text} and suppresses repeated hover in the same element', () => {
    const { tips, system } = createSystem({
      mouseover: [{ selector: '#action', text: 'Hover {text}' }],
    });
    system.start();
    const button = document.getElementById('action')!;
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(tips.textContent).toBe('Hover Save now');

    vi.advanceTimersByTime(4000);
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);

    document.body.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    expect(tips.classList.contains('waifu-tips-active')).toBe(true);
    system.stop();
  });

  it('ignores malformed selectors without throwing from page event handlers', () => {
    const { tips, system } = createSystem({
      mouseover: [{ selector: '[', text: 'broken' }],
      click: [{ selector: ':not(', text: 'broken' }],
    });
    system.start();
    const button = document.getElementById('action')!;
    expect(() => {
      button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }).not.toThrow();
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);
    system.stop();
  });

  it('shows click messages with {text}', () => {
    const { tips, system } = createSystem({
      click: [{ selector: '#action', text: 'Clicked {text}' }],
    });
    system.start();
    document
      .querySelector('#action span')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(tips.textContent).toBe('Clicked now');
    system.stop();
  });

  it('shows copy and visibility-change messages', () => {
    const { tips, system } = createSystem({
      message: { copy: 'copied', visibilitychange: 'welcome back' },
    });
    system.start();

    window.dispatchEvent(new Event('copy'));
    expect(tips.textContent).toBe('copied');

    vi.advanceTimersByTime(6000);
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(tips.textContent).toBe('welcome back');
    system.stop();
  });

  it('does not let automatic messages replace a page message and resumes afterwards', () => {
    const { tips, presenter, system } = createSystem({
      message: { default: ['auto'] },
    });
    system.start();
    presenter.show('from page', {
      priority: MESSAGE_PRIORITY.page,
      duration: 0,
    });
    vi.advanceTimersByTime(20_000);
    expect(tips.textContent).toBe('from page');

    presenter.clear();
    vi.advanceTimersByTime(20_000);
    expect(tips.textContent).toBe('auto');
    system.stop();
  });

  it('removes all listeners and timers on stop', () => {
    const { tips, system } = createSystem({
      message: { default: ['auto'], copy: 'copied' },
      click: [{ selector: '#action', text: 'clicked' }],
    });
    system.start();
    system.stop();

    window.dispatchEvent(new Event('mousemove'));
    window.dispatchEvent(new Event('copy'));
    document.getElementById('action')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    vi.advanceTimersByTime(120_000);
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);
  });
});
