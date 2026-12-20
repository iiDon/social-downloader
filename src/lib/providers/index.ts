import { ProviderError, type MediaResult, type Platform, type ProviderId, type Settings } from '@/types';
import { tikwm } from './tikwm';
import { fxtwitter, vxtwitter } from './twitter';
import { cobalt } from './cobalt';

export interface ProviderInfo {
  id: Exclude<ProviderId, 'auto'>;
  name: string;
  platforms: Platform[];
  /** i18n key with a one-line description. */
  hint: string;
  site: string;
}

export const PROVIDERS: ProviderInfo[] = [
  { id: 'tikwm', name: 'TikWM', platforms: ['tiktok'], hint: 'prov.tikwm', site: 'https://www.tikwm.com' },
  { id: 'fxtwitter', name: 'FxTwitter', platforms: ['twitter'], hint: 'prov.fxtwitter', site: 'https://github.com/FixTweet/FxTwitter' },
  { id: 'vxtwitter', name: 'VxTwitter', platforms: ['twitter'], hint: 'prov.vxtwitter', site: 'https://github.com/dylanpdx/BetterTwitFix' },
  { id: 'cobalt', name: 'Cobalt', platforms: ['tiktok', 'twitter', 'youtube', 'instagram', 'other'], hint: 'prov.cobalt', site: 'https://github.com/imputnet/cobalt' },
];

export const providerName = (id: ProviderId) => PROVIDERS.find((p) => p.id === id)?.name ?? id;

/** The order "Auto" tries services in, per platform. Cobalt is only tried when configured. */
function autoChain(platform: Platform, s: Settings): Exclude<ProviderId, 'auto'>[] {
  const hasCobalt = !!s.cobaltUrl.trim();
  const base: Record<Platform, Exclude<ProviderId, 'auto'>[]> = {
    tiktok: ['tikwm'],
    twitter: ['fxtwitter', 'vxtwitter'],
    youtube: [],
    instagram: [],
    other: [],
  };
  return hasCobalt ? [...base[platform], 'cobalt'] : base[platform];
}

function run(id: Exclude<ProviderId, 'auto'>, url: string, platform: Platform, s: Settings): Promise<MediaResult> {
  switch (id) {
    case 'tikwm':
      return tikwm(url);
    case 'fxtwitter':
      return fxtwitter(url);
    case 'vxtwitter':
      return vxtwitter(url);
    case 'cobalt':
      return cobalt(url, platform, { base: s.cobaltUrl, key: s.cobaltKey });
  }
}

export interface FetchOutcome {
  result: MediaResult;
  /** Services that failed before one worked (shown as a small note). */
  failed: { id: ProviderId; code: string }[];
}

export async function fetchMedia(url: string, platform: Platform, chosen: ProviderId, s: Settings): Promise<FetchOutcome> {
  let chain: Exclude<ProviderId, 'auto'>[];
  if (chosen === 'auto') {
    chain = autoChain(platform, s);
    if (!chain.length) throw new ProviderError(platform === 'youtube' || platform === 'instagram' ? 'err.needsCobalt' : 'err.unsupported');
  } else {
    const info = PROVIDERS.find((p) => p.id === chosen)!;
    if (!info.platforms.includes(platform)) throw new ProviderError('err.wrongProvider');
    chain = [chosen];
  }

  const failed: FetchOutcome['failed'] = [];
  let last: unknown;
  for (const id of chain) {
    try {
      return { result: await run(id, url, platform, s), failed };
    } catch (e) {
      last = e;
      failed.push({ id, code: e instanceof ProviderError ? e.code : 'err.generic' });
      // A deleted/private post won't appear on another service either.
      if (e instanceof ProviderError && (e.code === 'err.noMedia' || e.code === 'err.badLink')) break;
    }
  }
  // Prefer the clearest reason ("post not found") over a later service's generic failure.
  const notFound = failed.find((f) => f.code === 'err.notFound');
  if (notFound) throw new ProviderError('err.notFound');
  throw last instanceof ProviderError ? last : new ProviderError('err.generic');
}
