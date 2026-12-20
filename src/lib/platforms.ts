import type { Platform } from '@/types';

const HOSTS: [Platform, RegExp][] = [
  ['tiktok', /(^|\.)tiktok\.com$/],
  ['twitter', /(^|\.)(twitter\.com|x\.com|fxtwitter\.com|vxtwitter\.com|fixupx\.com)$/],
  ['youtube', /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/],
  ['instagram', /(^|\.)(instagram\.com|instagr\.am)$/],
];

/** Pulls the first http(s) link out of pasted text ("Check this https://… #fyp"). */
export function extractUrl(text: string): string | null {
  const match = text.trim().match(/https?:\/\/[^\s<>"']+/i);
  if (match) return match[0].replace(/[),.!?]+$/, '');
  const bare = text.trim();
  if (/^[\w-]+(\.[\w-]+)+\/\S*$/.test(bare)) return `https://${bare}`;
  return null;
}

export function detectPlatform(url: string): Platform | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\.|^m\.|^mobile\./, '');
  } catch {
    return null;
  }
  for (const [platform, re] of HOSTS) if (re.test(host)) return platform;
  return 'other';
}

export function tweetId(url: string): string | null {
  return url.match(/status(?:es)?\/(\d+)/)?.[1] ?? null;
}

export function youtubeId(url: string): string | null {
  return (
    url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/)?.[1] ?? null
  );
}

export function instagramId(url: string): string | null {
  return url.match(/\/(?:p|reel|reels|tv)\/([\w-]+)/)?.[1] ?? null;
}

export function tiktokId(url: string): string | null {
  return url.match(/\/(?:video|photo)\/(\d+)/)?.[1] ?? null;
}

export const PLATFORM_NAMES: Record<Platform, string> = {
  tiktok: 'TikTok',
  twitter: 'X',
  youtube: 'YouTube',
  instagram: 'Instagram',
  other: 'Link',
};
