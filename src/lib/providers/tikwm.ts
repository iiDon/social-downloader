import { ProviderError, type MediaItem, type MediaResult } from '@/types';
import { getJson } from './http';

interface TikwmData {
  id: string;
  title?: string;
  cover?: string;
  origin_cover?: string;
  duration?: number;
  play?: string;
  wmplay?: string;
  hdplay?: string;
  size?: number;
  wm_size?: number;
  hd_size?: number;
  music?: string;
  images?: string[];
  author?: { unique_id?: string; nickname?: string };
}

const abs = (u?: string) => (u && u.startsWith('/') ? `https://www.tikwm.com${u}` : u);

export async function tikwm(url: string): Promise<MediaResult> {
  const res = await getJson<{ code: number; msg?: string; data?: TikwmData }>(
    `https://www.tikwm.com/api/?hd=1&url=${encodeURIComponent(url)}`,
  );
  if (res.code !== 0 || !res.data) {
    if (/limit/i.test(res.msg ?? '')) throw new ProviderError('err.busy');
    throw new ProviderError('err.notFound', res.msg);
  }
  const d = res.data;
  const items: MediaItem[] = [];

  if (d.images?.length) {
    d.images.forEach((img) => items.push({ kind: 'image', url: img, ext: 'jpg', thumbnail: img }));
  } else {
    const hd = abs(d.hdplay);
    const sd = abs(d.play);
    if (hd) items.push({ kind: 'video', url: hd, ext: 'mp4', label: 'HD', size: d.hd_size });
    if (sd && sd !== hd) items.push({ kind: 'video', url: sd, ext: 'mp4', label: 'SD', size: d.size });
    const wm = abs(d.wmplay);
    if (wm) items.push({ kind: 'video', url: wm, ext: 'mp4', label: 'wm', size: d.wm_size });
  }
  const music = abs(d.music);
  if (music) items.push({ kind: 'audio', url: music, ext: 'mp3' });
  if (!items.length) throw new ProviderError('err.noMedia');

  return {
    platform: 'tiktok',
    provider: 'tikwm',
    id: d.id,
    author: d.author?.unique_id || d.author?.nickname,
    title: d.title,
    thumbnail: abs(d.cover || d.origin_cover),
    duration: d.duration,
    items,
  };
}
