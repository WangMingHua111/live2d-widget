import { WidgetError } from '../errors.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function loadModelJson(
  url: string,
  fetchFn: typeof fetch = fetch,
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetchFn(url);
  } catch (error) {
    throw new WidgetError('MODEL_FETCH_FAILED', `Failed to fetch model ${url}`, {
      cause: error,
    });
  }

  if (!response.ok) {
    throw new WidgetError(
      'MODEL_FETCH_FAILED',
      `Failed to fetch model ${url} (HTTP ${response.status})`,
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch (error) {
    throw new WidgetError('MODEL_JSON_INVALID', `Model ${url} is not valid JSON`, {
      cause: error,
    });
  }

  if (!isRecord(json)) {
    throw new WidgetError(
      'MODEL_JSON_INVALID',
      `Model ${url} must contain a JSON object`,
    );
  }
  return json;
}
