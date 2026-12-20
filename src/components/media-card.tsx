'use client';

import { useRef, useState } from 'react';
import { Check, Download, ExternalLink, Film, ImageIcon, Loader2, Music, RotateCcw } from 'lucide-react';
import type { MediaItem, MediaResult } from '@/types';
import { Button } from '@/components/ui/button';
import { saveFile, fmtDuration, fmtSize } from '@/lib/download';
import { fileName } from '@/lib/filename';
import { PLATFORM_NAMES } from '@/lib/platforms';
import { providerName } from '@/lib/providers';
import { cn } from '@/lib/utils';

type T = (key: string, vars?: Record<string, string | number>) => string;
type State = { status: 'idle' | 'saving' | 'saved' | 'opened' | 'error'; pct?: number; loaded?: number };

const KIND_ICON = { video: Film, image: ImageIcon, audio: Music };

export function MediaCard({ result, template, failedNote, t }: { result: MediaResult; template: string; failedNote?: string; t: T }) {
  const [states, setStates] = useState<Record<number, State>>({});
  const busy = useRef(false);
  const items = result.items;
  // Photos/carousel get numbered; quality variants of one video share a base name with a label.
  const visual = items.filter((i) => i.kind !== 'audio');
  const isCarousel = visual.length > 1 && visual.every((i) => i.kind === 'image' || !i.label);

  const nameFor = (item: MediaItem, idx: number) => {
    if (isCarousel) return fileName(result, item, visual.indexOf(item), visual.length, template);
    const base = fileName(result, item, 0, 1, template);
    return item.label && item.kind === 'video' && idx > 0 ? base.replace(/(\.\w+)$/, `_${item.label.toLowerCase()}$1`) : base;
  };

  const save = async (idx: number) => {
    const item = items[idx];
    setStates((s) => ({ ...s, [idx]: { status: 'saving', pct: 0 } }));
    try {
      const how = await saveFile(item.url, nameFor(item, idx), ({ loaded, total }) =>
        setStates((s) => ({ ...s, [idx]: { status: 'saving', loaded, pct: total ? Math.round((loaded / total) * 100) : undefined } })),
      );
      setStates((s) => ({ ...s, [idx]: { status: how } }));
    } catch {
      setStates((s) => ({ ...s, [idx]: { status: 'error' } }));
    }
  };

  const saveAll = async () => {
    if (busy.current) return;
    busy.current = true;
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'audio') continue;
      if (!isCarousel && i > 0) break; // for one video, "all" = best quality only
      await save(i);
    }
    busy.current = false;
  };

  const meta = [PLATFORM_NAMES[result.platform], result.author && `@${result.author}`, fmtDuration(result.duration)].filter(Boolean).join(' · ');

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
      <div className="flex gap-4 p-4">
        {result.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={result.thumbnail}
            alt=""
            referrerPolicy="no-referrer"
            className="size-20 shrink-0 rounded-xl bg-white/5 object-cover sm:size-24"
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
        ) : (
          <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-white/5 sm:size-24">
            <Film className="size-6 text-white/30" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs text-white/50">
            {meta} <span className="text-white/30">· {t('result.via', { p: providerName(result.provider) })}</span>
          </p>
          {result.title && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-white/90" dir="auto">{result.title}</p>}
          {failedNote && <p className="mt-1 text-xs text-amber-300/80">{failedNote}</p>}
        </div>
      </div>

      {isCarousel && (
        <div className="grid grid-cols-3 gap-2 px-4 pb-3 sm:grid-cols-4">
          {visual.map((item) => {
            const idx = items.indexOf(item);
            const st = states[idx]?.status ?? 'idle';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => save(idx)}
                disabled={st === 'saving'}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg bg-white/5 outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                aria-label={`${t(item.kind === 'image' ? 'kind.image' : 'kind.video')} ${visual.indexOf(item) + 1}`}
              >
                {item.thumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnail} alt="" referrerPolicy="no-referrer" className="size-full object-cover transition group-hover:scale-105" />
                )}
                <span className={cn('absolute inset-0 grid place-items-center bg-black/50 transition', st === 'idle' ? 'opacity-0 group-hover:opacity-100' : 'opacity-100')}>
                  {st === 'saving' ? <Loader2 className="size-5 animate-spin" /> : st === 'saved' ? <Check className="size-5 text-emerald-400" /> : <Download className="size-5" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-white/5 p-3">
        {(isCarousel ? items.filter((i) => i.kind === 'audio') : items).map((item) => {
          const idx = items.indexOf(item);
          return <Row key={idx} item={item} state={states[idx]} primary={idx === 0} onSave={() => save(idx)} name={nameFor(item, idx)} t={t} />;
        })}
        {isCarousel && (
          <Button onClick={saveAll} className="h-11 w-full rounded-xl bg-violet-600 text-white hover:bg-violet-500">
            <Download /> {t('result.downloadAll', { n: visual.length })}
          </Button>
        )}
      </div>
    </div>
  );
}

function Row({ item, state, primary, onSave, name, t }: { item: MediaItem; state?: State; primary: boolean; onSave: () => void; name: string; t: T }) {
  const Icon = KIND_ICON[item.kind];
  const st = state?.status ?? 'idle';
  const label = item.label === 'wm' ? t('label.wm') : item.label;
  return (
    <div className="flex items-center gap-3 rounded-xl px-2 py-1.5">
      <Icon className="size-4 shrink-0 text-white/40" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-white/90">
          {t(`kind.${item.kind}`)}
          {label && <span className="ms-2 rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] text-white/70">{label}</span>}
          {item.size ? <span className="ms-2 text-xs text-white/40">{fmtSize(item.size)}</span> : null}
        </p>
        <p className="truncate text-[11px] text-white/35" dir="ltr" title={name}>{name}</p>
        {st === 'saving' && (
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
            <div className={cn('h-full rounded-full bg-violet-500 transition-[width]', state?.pct === undefined && 'w-1/3 animate-pulse')} style={state?.pct !== undefined ? { width: `${state.pct}%` } : undefined} />
          </div>
        )}
      </div>
      <Button
        onClick={onSave}
        disabled={st === 'saving'}
        variant={primary ? 'default' : 'outline'}
        className={cn('h-10 min-w-24 shrink-0 rounded-xl', primary ? 'bg-violet-600 text-white hover:bg-violet-500' : 'border-white/10 bg-transparent text-white/80 hover:bg-white/10 hover:text-white')}
      >
        {st === 'saving' ? (
          <><Loader2 className="animate-spin" />{state?.pct !== undefined ? `${state.pct}%` : state?.loaded ? fmtSize(state.loaded) : t('result.saving')}</>
        ) : st === 'saved' ? (
          <><Check />{t('result.saved')}</>
        ) : st === 'opened' ? (
          <><ExternalLink />{t('result.opened')}</>
        ) : st === 'error' ? (
          <><RotateCcw />{t('result.retry')}</>
        ) : (
          <><Download />{t('result.save')}</>
        )}
      </Button>
    </div>
  );
}
