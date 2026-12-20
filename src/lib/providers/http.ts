import { ProviderError } from '@/types';

/** fetch with a timeout; turns network/CORS failures into a friendly error code. */
export async function getJson<T = unknown>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 20000,
): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: ctrl.signal, cache: 'no-store' });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new ProviderError('err.timeout');
    throw new ProviderError('err.network', (e as Error).message);
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 429) throw new ProviderError('err.busy');
  if (res.status === 404 || res.status === 410) throw new ProviderError('err.notFound', `HTTP ${res.status}`);
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ProviderError('err.badResponse', `HTTP ${res.status}`);
  }
  if (!res.ok && res.status >= 500) throw new ProviderError('err.serviceDown', `HTTP ${res.status}`);
  return body as T;
}

export function extFromUrl(url: string, fallback: string): string {
  const m = url.split('?')[0].match(/\.([a-z0-9]{2,4})$/i);
  return m ? m[1].toLowerCase() : fallback;
}
