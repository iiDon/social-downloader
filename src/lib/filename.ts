import type { MediaItem, MediaResult } from '@/types';

export const DEFAULT_TEMPLATE = '{platform}_{author}_{title}_{id}';

/** Removes characters Windows/macOS/Android reject and trims to a sane length. */
export function clean(part: string, max = 60): string {
  return part
    .normalize('NFC')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#@]\S+/g, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f\u200e\u200f\u202a-\u202e]+/g, ' ')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim()
    .replace(/[. ]+$/, '');
}

function stamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/**
 * Builds a unique, readable name per file, e.g.
 * "tiktok_scout2015_Scramble up ur name_6718335390845095173.mp4" or "x_nasa_Artemis_1790_2.jpg".
 * Several files from one post get _1, _2 … so they never overwrite each other.
 */
export function fileName(result: MediaResult, item: MediaItem, index: number, total: number, template: string): string {
  if (item.suggestedName && !template.trim()) return item.suggestedName;
  const tokens: Record<string, string> = {
    platform: result.platform === 'twitter' ? 'x' : result.platform,
    author: clean(result.author ?? '', 30),
    title: clean(result.title ?? '', 50),
    id: result.id ?? '',
    date: stamp(),
    n: total > 1 ? String(index + 1) : '',
  };
  let base = (template.trim() || DEFAULT_TEMPLATE).replace(/\{(\w+)\}/g, (_, k: string) => tokens[k] ?? '');
  base = base.replace(/[_\- ]{2,}/g, (m) => m[0]).replace(/^[_\- ]+|[_\- ]+$/g, '');
  if (!base) base = `${tokens.platform}_${stamp()}`;
  // Keep carousel items and quality variants apart even if the template has no {n}.
  if (total > 1 && !template.includes('{n}')) base += `_${index + 1}`;
  if (item.kind === 'audio') base += '_audio';
  return `${base}.${item.ext}`;
}
