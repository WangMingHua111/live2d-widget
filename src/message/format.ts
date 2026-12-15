import type {
  SeasonMessage,
  TimeGreeting,
} from './config.js';

export function randomText(
  text: string | string[],
  random: () => number = Math.random,
): string {
  if (!Array.isArray(text)) return text;
  if (text.length === 0) return '';
  return text[Math.min(Math.floor(random() * text.length), text.length - 1)];
}

export function formatTemplate(template: string, ...args: string[]): string {
  return template.replace(/\$(\d+)/g, (_, index: string) => {
    const i = parseInt(index, 10) - 1;
    return args[i] ?? '';
  });
}

export interface WelcomeContext {
  pathname: string;
  hour: number;
  title: string;
  referrer: string;
  hostname: string;
  time?: TimeGreeting[];
  welcome?: string;
  referrerTemplate?: string;
}

function hourInRange(hour: string, current: number): boolean {
  const [startText, endText] = hour.split('-');
  const start = Number(startText);
  const end = Number(endText ?? startText);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  return start <= current && current <= end;
}

export function pickWelcomeMessage(context: WelcomeContext): string {
  if (context.pathname === '/') {
    for (const { hour, text } of context.time ?? []) {
      if (hourInRange(hour, context.hour)) return text;
    }
  }

  if (!context.welcome) return '';
  const welcome = formatTemplate(context.welcome, context.title);
  if (!context.referrer || !context.referrerTemplate) return welcome;

  let referrer: URL;
  try {
    referrer = new URL(context.referrer);
  } catch {
    return welcome;
  }
  if (referrer.hostname === context.hostname) return welcome;
  return `${formatTemplate(context.referrerTemplate, referrer.hostname)}<br>${welcome}`;
}

function monthDayInRange(
  date: string,
  month: number,
  day: number,
): boolean {
  const [startText, endText = startText] = date.split('-');
  const [startMonth, startDay] = startText.split('/').map(Number);
  const [endMonth, endDay] = endText.split('/').map(Number);
  if (
    ![startMonth, startDay, endMonth, endDay].every(Number.isFinite)
  ) {
    return false;
  }
  const current = month * 100 + day;
  const start = startMonth * 100 + startDay;
  const end = endMonth * 100 + endDay;
  if (start <= end) {
    return start <= current && current <= end;
  }
  return current >= start || current <= end;
}

export function seasonalMessages(
  seasons: SeasonMessage[] | undefined,
  now: Date,
  random: () => number = Math.random,
): string[] {
  if (!seasons) return [];
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const year = String(now.getFullYear());
  const messages: string[] = [];

  for (const season of seasons) {
    if (!monthDayInRange(season.date, month, day)) continue;
    messages.push(randomText(season.text, random).replace('{year}', year));
  }
  return messages;
}
