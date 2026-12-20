export interface Progress {
  loaded: number;
  total?: number;
}

/**
 * Downloads a file in the browser and saves it with our own file name.
 * Media CDNs (TikTok, X) allow cross-origin reads, so we stream into a Blob
 * and show progress. If a CDN blocks that, we fall back to opening the link,
 * which still works but the browser picks the name.
 */
export async function saveFile(
  url: string,
  name: string,
  onProgress?: (p: Progress) => void,
  signal?: AbortSignal,
): Promise<'saved' | 'opened'> {
  let res: Response;
  try {
    res = await fetch(url, { signal, referrerPolicy: 'no-referrer' });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    window.open(url, '_blank', 'noopener,noreferrer');
    return 'opened';
  }

  const total = Number(res.headers.get('content-length')) || undefined;
  const reader = res.body.getReader();
  const chunks: BlobPart[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress?.({ loaded, total });
  }

  const blob = new Blob(chunks, { type: res.headers.get('content-type') ?? 'application/octet-stream' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
  return 'saved';
}

export function fmtSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1e6) return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
  if (bytes < 1e9) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${(bytes / 1e9).toFixed(2)} GB`;
}

export function fmtDuration(sec?: number): string {
  if (!sec) return '';
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
