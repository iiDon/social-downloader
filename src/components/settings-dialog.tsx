'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { Settings } from '@/types';
import { Input } from '@/components/ui/input';
import { PROVIDERS } from '@/lib/providers';
import { DEFAULT_TEMPLATE, fileName } from '@/lib/filename';
import { cn } from '@/lib/utils';

type T = (key: string, vars?: Record<string, string | number>) => string;

const field = 'h-11 rounded-xl border-white/10 bg-white/5 text-sm text-white placeholder:text-white/30';

export function SettingsDialog({
  open,
  onClose,
  settings,
  update,
  t,
}: {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  t: T;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const example = fileName(
    { platform: 'tiktok', provider: 'tikwm', id: '7301234567890', author: 'nasa', title: 'Artemis launch 🚀 #space', items: [] },
    { kind: 'video', url: '', ext: 'mp4' },
    0,
    1,
    settings.nameTemplate,
  );

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-neutral-950 p-0 text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <h2 className="text-base font-semibold">{t('settings')}</h2>
        <button type="button" onClick={onClose} aria-label={t('settings.close')} className="grid size-9 cursor-pointer place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white">
          <X className="size-4" />
        </button>
      </div>

      <div className="flex max-h-[70vh] flex-col gap-5 overflow-y-auto px-5 py-5">
        <section>
          <p className="mb-2 text-sm font-medium">{t('settings.lang')}</p>
          <div className="grid grid-cols-2 gap-2">
            {(['ar', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => update({ lang: l })}
                className={cn('h-10 cursor-pointer rounded-xl border text-sm', settings.lang === l ? 'border-violet-500 bg-violet-500/15' : 'border-white/10 hover:bg-white/5')}
              >
                {l === 'ar' ? 'العربية' : 'English'}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="mb-2 text-sm font-medium">{t('settings.provider')}</p>
          <div className="flex flex-col gap-1.5">
            {[{ id: 'auto' as const, name: t('provider.auto'), hint: 'provider.autoHint' }, ...PROVIDERS].map((p) => (
              <label key={p.id} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3', settings.provider === p.id ? 'border-violet-500 bg-violet-500/10' : 'border-white/10 hover:bg-white/5')}>
                <input type="radio" name="provider" className="mt-1 accent-violet-500" checked={settings.provider === p.id} onChange={() => update({ provider: p.id })} />
                <span>
                  <span className="block text-sm">{p.name}</span>
                  <span className="block text-xs text-white/50">{t(p.hint)}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <label className="text-sm font-medium" htmlFor="cobalt-url">{t('settings.cobaltUrl')}</label>
          <Input id="cobalt-url" dir="ltr" type="url" inputMode="url" placeholder="https://cobalt.example.com" value={settings.cobaltUrl} onChange={(e) => update({ cobaltUrl: e.target.value })} className={field} />
          <p className="text-xs text-white/40">{t('settings.cobaltUrlHint')}</p>
          <label className="mt-1 text-sm font-medium" htmlFor="cobalt-key">{t('settings.cobaltKey')}</label>
          <Input id="cobalt-key" dir="ltr" type="password" autoComplete="off" value={settings.cobaltKey} onChange={(e) => update({ cobaltKey: e.target.value })} className={field} />
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium" htmlFor="name-tpl">{t('settings.name')}</label>
            {settings.nameTemplate !== DEFAULT_TEMPLATE && (
              <button type="button" onClick={() => update({ nameTemplate: DEFAULT_TEMPLATE })} className="cursor-pointer text-xs text-violet-300 hover:underline">{t('settings.reset')}</button>
            )}
          </div>
          <Input id="name-tpl" dir="ltr" value={settings.nameTemplate} onChange={(e) => update({ nameTemplate: e.target.value })} className={cn(field, 'font-mono')} />
          <p className="text-xs text-white/40" dir="ltr">{t('settings.nameHint')}</p>
          <p className="truncate rounded-lg bg-white/5 px-3 py-2 font-mono text-xs text-white/70" dir="ltr">{t('settings.preview', { name: example })}</p>
        </section>

        <p className="text-xs leading-relaxed text-white/40">{t('settings.privacy')}</p>
      </div>
    </dialog>
  );
}
