import { describe, expect, it } from 'vitest';
import { normalizeMessageConfig } from '../src/message/config.js';

describe('normalizeMessageConfig', () => {
  it('keeps supported message behavior settings', () => {
    const config = normalizeMessageConfig({
      message: {
        default: ['hello', 2],
        console: 'debug',
        copy: 'copied',
        visibilitychange: 'welcome back',
        welcome: 'hi $1',
        referrer: 'from $1',
        photo: 'removed',
      },
      time: [{ hour: '00-06', text: 'night' }, { hour: 'bad', text: 'x' }],
      seasons: [{ date: '12/01-12/31', text: 'winter {year}' }],
      mouseover: [
        { selector: '.help', text: ['help', 'hint'] },
        { selector: '', text: 'ignored' },
      ],
      click: [{ selector: 'button', text: 'clicked {text}' }],
      models: [{ name: 'ignored' }],
    });

    expect(config).toEqual({
      message: {
        default: ['hello'],
        copy: 'copied',
        visibilitychange: 'welcome back',
        welcome: 'hi $1',
        referrer: 'from $1',
      },
      time: [{ hour: '00-06', text: 'night' }],
      seasons: [{ date: '12/01-12/31', text: 'winter {year}' }],
      mouseover: [{ selector: '.help', text: ['help', 'hint'] }],
      click: [{ selector: 'button', text: 'clicked {text}' }],
    });
  });

  it('normalizes non-object or empty input to an empty rule config', () => {
    expect(normalizeMessageConfig(null)).toEqual({});
    expect(normalizeMessageConfig([])).toEqual({});
    expect(normalizeMessageConfig('bad')).toEqual({});
    expect(normalizeMessageConfig({ message: 'bad', mouseover: {} })).toEqual({});
  });

  it('accepts a single string where an array of texts is allowed', () => {
    expect(
      normalizeMessageConfig({
        message: { default: 'single', copy: 'copied' },
        mouseover: [{ selector: 'a', text: 'link {text}' }],
      }),
    ).toEqual({
      message: { default: ['single'], copy: 'copied' },
      mouseover: [{ selector: 'a', text: 'link {text}' }],
    });
  });
});
