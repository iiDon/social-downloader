import { ProviderError, type MediaItem, type MediaResult } from '@/types';
import { tweetId } from '@/lib/platforms';
import { extFromUrl, getJson } from './http';

interface FxMedia {
  type: 'video' | 'gif' | 'photo';
  url: string;
  thumbnail_url?: string;
  width?: number;
  height?: number;
  duration?: number;
  formats?: { url: string; container?: string; bitrate?: number }[];
}

/** FxTwitter (api.fxtwitter.com): full quality list, photos and GIFs. */
export async function fxtwitter(url: string): Promise<MediaResult> {
  const id = tweetId(url);
  if (!id) throw new ProviderError('err.badLink');
  const res = await getJson<{
    code: number;
    message?: string;
    tweet?: { id: string; text?: string; author?: { screen_name?: string }; media?: { all?: FxMedia[] } };
  }>(`https://api.fxtwitter.com/status/${id}`);
  if (res.code !== 200 || !res.tweet) throw new ProviderError('err.notFound', res.message);
  const media = res.tweet.media?.all ?? [];
  if (!media.length) throw new ProviderError('err.noMedia');

  const items: MediaItem[] = [];
  for (const m of media) {
    if (m.type === 'photo') {
      const orig = m.url.includes('pbs.twimg.com') ? `${m.url.split('?')[0]}?name=orig` : m.url;
      items.push({ kind: 'image', url: orig, ext: extFromUrl(m.url, 'jpg'), thumbnail: m.url, width: m.width, height: m.height });
      continue;
    }
    // Best mp4 first, then one lighter option so phones on slow data have a choice.
    const mp4s = (m.formats ?? [])
      .filter((f) => f.container === 'mp4' && f.url)
      .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
    const picks = mp4s.length ? [mp4s[0], ...(mp4s.length > 2 ? [mp4s[Math.floor(mp4s.length / 2)]] : [])] : [{ url: m.url }];
    for (const f of picks) {
      const res = f.url.match(/\/(\d+)x(\d+)\//);
      const label = res ? `${Math.min(+res[1], +res[2])}p` : m.type === 'gif' ? 'GIF' : undefined;
      items.push({ kind: 'video', url: f.url, ext: 'mp4', label, thumbnail: m.thumbnail_url });
    }
  }

  return {
    platform: 'twitter',
    provider: 'fxtwitter',
    id: res.tweet.id,
    author: res.tweet.author?.screen_name,
    title: res.tweet.text,
    thumbnail: media[0].thumbnail_url ?? (media[0].type === 'photo' ? media[0].url : undefined),
    duration: media.find((m) => m.duration)?.duration,
    items,
  };
}

/** VxTwitter (api.vxtwitter.com): simpler, good fallback when FxTwitter is down. */
export async function vxtwitter(url: string): Promise<MediaResult> {
  const id = tweetId(url);
  if (!id) throw new ProviderError('err.badLink');
  const res = await getJson<{
    tweetID?: string;
    text?: string;
    user_screen_name?: string;
    media_extended?: { type: string; url: string; thumbnail_url?: string; duration_millis?: number }[];
    error?: string;
  }>(`https://api.vxtwitter.com/Twitter/status/${id}`);
  if (res.error || !res.media_extended) throw new ProviderError('err.notFound', res.error);
  if (!res.media_extended.length) throw new ProviderError('err.noMedia');

  const items: MediaItem[] = res.media_extended.map((m) =>
    m.type === 'image'
      ? { kind: 'image', url: m.url, ext: extFromUrl(m.url, 'jpg'), thumbnail: m.thumbnail_url ?? m.url }
      : { kind: 'video', url: m.url, ext: 'mp4', thumbnail: m.thumbnail_url, label: m.type === 'gif' ? 'GIF' : undefined },
  );
  return {
    platform: 'twitter',
    provider: 'vxtwitter',
    id: res.tweetID ?? id,
    author: res.user_screen_name,
    title: res.text,
    thumbnail: res.media_extended[0].thumbnail_url,
    duration: res.media_extended.find((m) => m.duration_millis)?.duration_millis
      ? (res.media_extended.find((m) => m.duration_millis)!.duration_millis! / 1000)
      : undefined,
    items,
  };
}
