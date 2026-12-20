'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Platform, ProviderId, Settings } from '@/types';
import { DEFAULT_TEMPLATE } from './filename';

export const DEFAULT_SETTINGS: Settings = {
  provider: 'auto',
  cobaltUrl: '',
  cobaltKey: '',
  nameTemplate: DEFAULT_TEMPLATE,
  lang: 'ar',
};

export interface HistoryEntry {
  url: string;
  platform: Platform;
  provider: ProviderId;
  title?: string;
  author?: string;
  thumbnail?: string;
  at: number;
}

/** localStorage-backed state that is safe during SSR (reads after mount). */
function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue((v) => (typeof v === 'object' && !Array.isArray(v) ? { ...v, ...JSON.parse(raw) } : JSON.parse(raw)));
    } catch {
      /* ignore broken storage */
    }
    setReady(true);
  }, [key]);
  const update = useCallback(
    (next: T | ((prev: T) => T)) =>
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(key, JSON.stringify(v));
        } catch {
          /* quota or private mode */
        }
        return v;
      }),
    [key],
  );
  return [value, update, ready] as const;
}

export function useSettings() {
  return useStored<Settings>('sd.settings', DEFAULT_SETTINGS);
}

export function useHistory() {
  const [list, setList] = useStored<HistoryEntry[]>('sd.history', []);
  const add = useCallback(
    (e: HistoryEntry) => setList((prev) => [e, ...prev.filter((p) => p.url !== e.url)].slice(0, 12)),
    [setList],
  );
  const clear = useCallback(() => setList([]), [setList]);
  return { list, add, clear };
}
