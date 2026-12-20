export type Platform = 'tiktok' | 'twitter' | 'youtube' | 'instagram' | 'other';

export type MediaKind = 'video' | 'image' | 'audio';

/** One downloadable file (a video, one photo of a carousel, or the audio track). */
export interface MediaItem {
  kind: MediaKind;
  url: string;
  /** File extension without the dot, e.g. "mp4". */
  ext: string;
  /** Short quality label shown on the button, e.g. "HD", "720p", "No watermark". */
  label?: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  /** Bytes, when the service tells us. */
  size?: number;
  /** A name suggested by the service (Cobalt). Used as-is when present. */
  suggestedName?: string;
}

/** What a provider returns for one link. */
export interface MediaResult {
  platform: Platform;
  provider: ProviderId;
  /** Post / video id, used to make file names unique. */
  id?: string;
  author?: string;
  title?: string;
  thumbnail?: string;
  /** Seconds. */
  duration?: number;
  items: MediaItem[];
}

export type ProviderId = 'auto' | 'tikwm' | 'fxtwitter' | 'vxtwitter' | 'cobalt';

export interface Settings {
  provider: ProviderId;
  cobaltUrl: string;
  cobaltKey: string;
  /** Name pattern; tokens: {platform} {author} {title} {id} {date} {n} */
  nameTemplate: string;
  lang: 'ar' | 'en';
}

export class ProviderError extends Error {
  constructor(
    /** i18n key of the message shown to the user. */
    public code: string,
    public detail?: string,
  ) {
    super(detail ?? code);
  }
}
