import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessagePresenter, MESSAGE_PRIORITY } from '../src/message/presenter.js';

function createTips() {
  const tips = document.createElement('div');
  tips.id = 'waifu-tips';
  document.body.appendChild(tips);
  return tips;
}

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.useRealTimers();
});

describe('MessagePresenter', () => {
  it('shows text and hides it after the timeout', () => {
    const tips = createTips();
    const presenter = new MessagePresenter(tips);
    expect(
      presenter.show('hello', { priority: MESSAGE_PRIORITY.page, duration: 1000 }),
    ).toBe(true);
    expect(tips.textContent).toBe('hello');
    expect(tips.classList.contains('waifu-tips-active')).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);
  });

  it('renders configured HTML but treats default messages as plain text', () => {
    const tips = createTips();
    const presenter = new MessagePresenter(tips);
    presenter.show('<b>rich</b>', {
      priority: MESSAGE_PRIORITY.automatic,
      html: true,
    });
    expect(tips.querySelector('b')?.textContent).toBe('rich');

    presenter.show('<i>plain</i>', { priority: MESSAGE_PRIORITY.page });
    expect(tips.innerHTML).toBe('&lt;i&gt;plain&lt;/i&gt;');
  });

  it('ignores lower priority messages but replaces equal or higher priority messages', () => {
    const tips = createTips();
    const presenter = new MessagePresenter(tips);

    presenter.show('auto', { priority: MESSAGE_PRIORITY.automatic });
    expect(
      presenter.show('hover', { priority: MESSAGE_PRIORITY.rule }),
    ).toBe(false);
    expect(tips.textContent).toBe('auto');

    expect(
      presenter.show('auto 2', { priority: MESSAGE_PRIORITY.automatic }),
    ).toBe(true);
    expect(tips.textContent).toBe('auto 2');

    expect(
      presenter.show('page', { priority: MESSAGE_PRIORITY.page }),
    ).toBe(true);
    expect(tips.textContent).toBe('page');
  });

  it('keeps duration zero messages until replaced or cleared', () => {
    const tips = createTips();
    const presenter = new MessagePresenter(tips);
    presenter.show('sticky', {
      priority: MESSAGE_PRIORITY.page,
      duration: 0,
    });
    vi.advanceTimersByTime(60_000);
    expect(tips.classList.contains('waifu-tips-active')).toBe(true);

    expect(
      presenter.show('auto', { priority: MESSAGE_PRIORITY.automatic }),
    ).toBe(false);

    presenter.clear();
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);
    expect(
      presenter.show('auto', { priority: MESSAGE_PRIORITY.automatic }),
    ).toBe(true);
  });

  it('resets the timer when a message is replaced and ignores empty text', () => {
    const tips = createTips();
    const presenter = new MessagePresenter(tips);
    presenter.show('one', { priority: 9, duration: 1000 });
    vi.advanceTimersByTime(800);
    presenter.show('two', { priority: 9, duration: 1000 });
    vi.advanceTimersByTime(500);
    expect(tips.classList.contains('waifu-tips-active')).toBe(true);
    vi.advanceTimersByTime(500);
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);

    expect(presenter.show('', { priority: 100 })).toBe(false);
  });

  it('cancels active timers when destroyed', () => {
    const tips = createTips();
    const presenter = new MessagePresenter(tips);
    presenter.show('hello', { priority: 9, duration: 1000 });
    presenter.destroy();
    vi.advanceTimersByTime(1000);
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);
  });
});
