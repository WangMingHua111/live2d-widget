export interface TimeGreeting {
  hour: string;
  text: string;
}

export interface SelectorMessage {
  selector: string;
  text: string | string[];
}

export interface SeasonMessage {
  date: string;
  text: string | string[];
}

export interface MessageTexts {
  default?: string[];
  copy?: string;
  visibilitychange?: string;
  welcome?: string;
  referrer?: string;
}

export interface MessageConfig {
  message?: MessageTexts;
  time?: TimeGreeting[];
  seasons?: SeasonMessage[];
  mouseover?: SelectorMessage[];
  click?: SelectorMessage[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textOrArray(value: unknown): string | string[] | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const items = value.filter((item): item is string => typeof item === 'string');
    return items.length > 0 ? items : undefined;
  }
  return undefined;
}

function textArray(value: unknown): string[] | undefined {
  const normalized = textOrArray(value);
  if (typeof normalized === 'string') return [normalized];
  return normalized;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function normalizeSelectorRules(value: unknown): SelectorMessage[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const rules: SelectorMessage[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    if (typeof entry.selector !== 'string' || entry.selector.trim() === '') continue;
    const text = textOrArray(entry.text);
    if (text === undefined) continue;
    rules.push({ selector: entry.selector, text });
  }
  return rules.length > 0 ? rules : undefined;
}

export function normalizeMessageConfig(input: unknown): MessageConfig {
  if (!isRecord(input)) return {};
  const config: MessageConfig = {};

  if (isRecord(input.message)) {
    const source = input.message;
    const message: MessageTexts = {};
    const defaults = textArray(source.default);
    if (defaults) message.default = defaults;
    const copy = optionalString(source.copy);
    if (copy !== undefined) message.copy = copy;
    const visibility = optionalString(source.visibilitychange);
    if (visibility !== undefined) message.visibilitychange = visibility;
    const welcome = optionalString(source.welcome);
    if (welcome !== undefined) message.welcome = welcome;
    const referrer = optionalString(source.referrer);
    if (referrer !== undefined) message.referrer = referrer;
    if (Object.keys(message).length > 0) config.message = message;
  }

  if (Array.isArray(input.time)) {
    const time: TimeGreeting[] = [];
    for (const entry of input.time) {
      if (
        isRecord(entry) &&
        typeof entry.hour === 'string' &&
        /^\d{1,2}-\d{1,2}$/.test(entry.hour) &&
        typeof entry.text === 'string'
      ) {
        time.push({ hour: entry.hour, text: entry.text });
      }
    }
    if (time.length > 0) config.time = time;
  }

  if (Array.isArray(input.seasons)) {
    const seasons: SeasonMessage[] = [];
    for (const entry of input.seasons) {
      if (!isRecord(entry) || typeof entry.date !== 'string') continue;
      const text = textOrArray(entry.text);
      if (text === undefined) continue;
      seasons.push({ date: entry.date, text });
    }
    if (seasons.length > 0) config.seasons = seasons;
  }

  const mouseover = normalizeSelectorRules(input.mouseover);
  if (mouseover) config.mouseover = mouseover;
  const click = normalizeSelectorRules(input.click);
  if (click) config.click = click;

  return config;
}
