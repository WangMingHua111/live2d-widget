import { describe, expect, it } from 'vitest';
import {
  formatTemplate,
  pickWelcomeMessage,
  seasonalMessages,
} from '../src/message/format.js';

describe('formatTemplate', () => {
  it('replaces numbered placeholders and leaves missing arguments empty', () => {
    expect(formatTemplate('from $1 to $2 ($3)', 'A')).toBe('from A to  ()');
  });

  it('supports multi-digit placeholders', () => {
    expect(formatTemplate('$2 $1', 'first', 'second')).toBe('second first');
  });
});

describe('pickWelcomeMessage', () => {
  const time = [
    { hour: '0-6', text: 'night' },
    { hour: '18-23', text: 'evening' },
  ];

  it('uses the homepage time greeting when the hour is in range', () => {
    expect(
      pickWelcomeMessage({
        pathname: '/',
        hour: 23,
        title: 'Home',
        referrer: '',
        hostname: 'example.com',
        time,
        welcome: 'Welcome to $1',
      }),
    ).toBe('evening');
  });

  it('uses the welcome template outside the homepage and adds a cross-site referrer', () => {
    expect(
      pickWelcomeMessage({
        pathname: '/docs',
        hour: 23,
        title: 'Docs',
        referrer: 'https://other.test/page',
        hostname: 'example.com',
        time,
        welcome: 'Welcome to $1',
        referrerTemplate: 'From $1',
      }),
    ).toBe('From other.test<br>Welcome to Docs');
  });

  it('omits the referrer for same-site navigation and handles empty or invalid referrers', () => {
    const base = {
      pathname: '/docs',
      hour: 3,
      title: 'Docs',
      hostname: 'example.com',
      time,
      welcome: 'Welcome to $1',
      referrerTemplate: 'From $1',
    };
    expect(
      pickWelcomeMessage({ ...base, referrer: 'https://example.com/a' }),
    ).toBe('Welcome to Docs');
    expect(pickWelcomeMessage({ ...base, referrer: 'not a url' })).toBe(
      'Welcome to Docs',
    );
  });

  it('returns an empty string without a matching time or welcome template', () => {
    expect(
      pickWelcomeMessage({
        pathname: '/other',
        hour: 3,
        title: 'x',
        referrer: '',
        hostname: 'example.com',
        time,
      }),
    ).toBe('');
  });
});

describe('seasonalMessages', () => {
  const seasons = [
    { date: '12/01-12/31', text: ['winter {year}', 'cold {year}'] },
    { date: '6/1-6/30', text: 'summer {year}' },
  ];

  it('selects seasonal texts inside inclusive date ranges and replaces the year', () => {
    expect(seasonalMessages(seasons, new Date(2026, 11, 1), () => 0)).toEqual([
      'winter 2026',
    ]);
    expect(seasonalMessages(seasons, new Date(2026, 11, 31), () => 0.99)).toEqual([
      'cold 2026',
    ]);
  });

  it('supports seasonal ranges that cross the new year', () => {
    const winter = [{ date: '12/1-2/28', text: 'winter {year}' }];
    expect(seasonalMessages(winter, new Date(2026, 11, 1))).toEqual(['winter 2026']);
    expect(seasonalMessages(winter, new Date(2027, 0, 15))).toEqual(['winter 2027']);
    expect(seasonalMessages(winter, new Date(2027, 1, 28))).toEqual(['winter 2027']);
    expect(seasonalMessages(winter, new Date(2027, 2, 1))).toEqual([]);
    expect(seasonalMessages(winter, new Date(2026, 10, 30))).toEqual([]);
  });

  it('returns nothing outside all ranges and does not mutate the source', () => {
    const copy = JSON.parse(JSON.stringify(seasons));
    expect(seasonalMessages(seasons, new Date(2026, 2, 1))).toEqual([]);
    expect(seasons).toEqual(copy);
  });
});
