import { ProviderError, type MediaItem, type MediaResult, type Platform } from '@/types';
import { instagramId, tiktokId, tweetId, youtubeId } from '@/lib/platforms';
import { extFromUrl, getJson } from './http';

type CobaltResponse =
  | { status: 'tunnel' | 'redirect'; url: string; filename?: string }
  | { status: 'picker'; picker: { type: 'photo' | 'video' | 'gif'; url: string; thumb?: string }[]; audio?: string; audioFilename?: string }
  | { status: 'error'; error: { code: string } }
  | { status: 'local-processing'; tunnel?: string[]; output?: { filename?: string } };

const idFor = (platform: Platform, url: string) =>
  ({ tiktok: tiktokId, twitter: tweetId, youtube: youtubeId, instagram: instagramId, other: () => null })[platform](url) ?? undefined;

/**
 * Cobalt (github.com/imputnet/cobalt). The public api.cobalt.tools needs a key,
 * so the user points this at their own instance (and optional API key) in Settings.
 */
export async function cobalt(
  url: string,
  platform: Platform,
  opts: { base: string; key?: string; audioOnly?: boolean },
): Promise<MediaResult> {
  const base = opts.base.trim().replace(/\/+$/, '');
  if (!base) throw new ProviderError('err.cobaltMissing');
  const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
  if (opts.key?.trim()) headers.Authorization = `Api-Key ${opts.key.trim()}`;

  const res = await getJson<CobaltResponse>(`${base}/`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      url,
      videoQuality: '1080',
      downloadMode: opts.audioOnly ? 'audio' : 'auto',
      filenameStyle: 'pretty',
      alwaysProxy: true,
    }),
  });

  if (res.status === 'error') {
    const code = res.error?.code ?? '';
    if (code.includes('auth')) throw new ProviderError('err.cobaltAuth', code);
    if (code.includes('rate')) throw new ProviderError('err.busy', code);
    if (code.includes('unsupported') || code.includes('link.invalid')) throw new ProviderError('err.unsupported', code);
    throw new ProviderError('err.notFound', code);
  }

  const items: MediaItem[] = [];
  if (res.status === 'tunnel' || res.status === 'redirect') {
    const name = res.filename;
    const ext = name?.split('.').pop()?.toLowerCase() || extFromUrl(res.url, 'mp4');
    const kind = /^(mp3|ogg|opus|wav|m4a)$/.test(ext) ? 'audio' : /^(jpe?g|png|webp|gif)$/.test(ext) ? 'image' : 'video';
    items.push({ kind, url: res.url, ext, suggestedName: name });
  } else if (res.status === 'picker') {
    for (const p of res.picker) {
      items.push(
        p.type === 'photo'
          ? { kind: 'image', url: p.url, ext: extFromUrl(p.url, 'jpg'), thumbnail: p.thumb ?? p.url }
          : { kind: 'video', url: p.url, ext: 'mp4', thumbnail: p.thumb, label: p.type === 'gif' ? 'GIF' : undefined },
      );
    }
    if (res.audio) items.push({ kind: 'audio', url: res.audio, ext: 'mp3', suggestedName: res.audioFilename });
  } else {
    // Newer instances may ask the browser to merge streams itself; we don't do that.
    throw new ProviderError('err.unsupported', res.status);
  }
  if (!items.length) throw new ProviderError('err.noMedia');

  return {
    platform,
    provider: 'cobalt',
    id: idFor(platform, url),
    title: items[0].suggestedName?.replace(/\.[^.]+$/, ''),
    thumbnail: items.find((i) => i.thumbnail)?.thumbnail ?? (platform === 'youtube' && youtubeId(url) ? `https://i.ytimg.com/vi/${youtubeId(url)}/hqdefault.jpg` : undefined),
    items,
  };
}
