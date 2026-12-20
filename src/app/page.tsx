'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, ChevronDown, Clipboard, Loader2, Settings2, Trash2, X } from 'lucide-react';
import { ProviderError, type Platform, type ProviderId, type Settings } from '@/types';
import { Button } from '@/components/ui/button';
import { MediaCard } from '@/components/media-card';
import { SettingsDialog } from '@/components/settings-dialog';
import { detectPlatform, extractUrl, PLATFORM_NAMES } from '@/lib/platforms';
import { fetchMedia, PROVIDERS, providerName, type FetchOutcome } from '@/lib/providers';
import { translate } from '@/lib/i18n';
import { useHistory, useSettings } from '@/lib/store';
import { cn } from '@/lib/utils';

export default function Home() {
  const [settings, setSettings, ready] = useSettings();
  const history = useHistory();
  const [input, setInput] = useState('');
  const [provider, setProvider] = useState<ProviderId>('auto');
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<FetchOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reqId = useRef(0);

  const lang = settings.lang;
  const t = useCallback((k: string, v?: Record<string, string | number>) => translate(lang, k, v), [lang]);

  // Follow the saved default once storage has loaded, and whenever the default changes.
  useEffect(() => {
    if (ready) setProvider(settings.provider);
  }, [ready, settings.provider]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('app.title');
  }, [lang, t]);

  const url = useMemo(() => extractUrl(input), [input]);
  const platform: Platform | null = url ? detectPlatform(url) : null;
  const choices = useMemo(() => PROVIDERS.filter((p) => !platform || p.platforms.includes(platform)), [platform]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), [setSettings]);

  const run = useCallback(
    async (raw: string, chosen: ProviderId) => {
      const link = extractUrl(raw);
      const id = ++reqId.current;
      setOutcome(null);
      setError(null);
      if (!link) return setError('err.badLink');
      const p = detectPlatform(link);
      if (!p) return setError('err.badLink');
      setLoading(true);
      try {
        const res = await fetchMedia(link, p, chosen, settings);
        if (id !== reqId.current) return; // a newer request replaced this one
        setOutcome(res);
        history.add({ url: link, platform: p, provider: res.result.provider, title: res.result.title, author: res.result.author, thumbnail: res.result.thumbnail, at: Date.now() });
      } catch (e) {
        if (id !== reqId.current) return;
        setError(e instanceof ProviderError ? e.code : 'err.generic');
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [settings, history],
  );

  // Share target / bookmarklet: /?url=https://…
  useEffect(() => {
    if (!ready) return;
    const shared = new URLSearchParams(window.location.search).get('url') ?? new URLSearchParams(window.location.search).get('text');
    if (shared) {
      setInput(shared);
      window.history.replaceState(null, '', '/');
      run(shared, settings.provider);
    }
    // run only once after settings load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setInput(text);
      if (extractUrl(text)) run(text, provider);
    } catch {
      inputRef.current?.focus();
    }
  };

  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const failedNote = outcome?.failed.length ? t('result.fallback', { p: outcome.failed.map((f) => providerName(f.id)).join('، ') }) : undefined;

  return (
    <div className="min-h-dvh bg-[#09090b] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(60rem_30rem_at_50%_-10%,rgba(139,92,246,0.18),transparent)]" />

      <main className="relative mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-16 pt-10 sm:pt-16">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('app.title')}</h1>
            <p className="mt-1 text-sm text-white/50">{t('app.sub')}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => update({ lang: lang === 'ar' ? 'en' : 'ar' })}
              className="h-9 cursor-pointer rounded-lg px-2.5 text-sm text-white/60 hover:bg-white/10 hover:text-white"
            >
              {lang === 'ar' ? 'EN' : 'ع'}
            </button>
            <button type="button" onClick={() => setShowSettings(true)} aria-label={t('settings')} className="grid size-9 cursor-pointer place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white">
              <Settings2 className="size-5" />
            </button>
          </div>
        </header>

        <form
          className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 shadow-2xl shadow-black/40"
          onSubmit={(e) => {
            e.preventDefault();
            run(input, provider);
          }}
        >
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              placeholder={t('input.placeholder')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text');
                if (extractUrl(text)) setTimeout(() => run(text, provider), 0);
              }}
              className={cn('h-12 w-full rounded-xl border border-white/10 bg-black/40 ps-4 text-[15px] outline-none placeholder:text-white/30 focus:border-violet-500/60', lang === 'ar' && 'placeholder:text-right', input ? 'pe-10' : 'pe-4')}
            />
            {input && (
              <button type="button" onClick={() => { setInput(''); setOutcome(null); setError(null); inputRef.current?.focus(); }} aria-label={t('input.clear')} className="absolute end-2 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-white/40 hover:bg-white/10 hover:text-white">
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/30 ps-3 text-sm">
              <span className="shrink-0 text-white/40">{t('provider')}</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as ProviderId)}
                className="h-10 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pe-8 text-white outline-none [&>option]:bg-neutral-900"
              >
                <option value="auto">{t('provider.auto')}{settings.provider === 'auto' ? ` · ${t('provider.default')}` : ''}</option>
                {choices.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{settings.provider === p.id ? ` · ${t('provider.default')}` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-3 size-4 text-white/40" />
            </label>
            <Button type="button" variant="outline" onClick={paste} className="h-10 rounded-xl border-white/10 bg-transparent text-white/80 hover:bg-white/10 hover:text-white">
              <Clipboard /> {t('input.paste')}
            </Button>
            <Button type="submit" disabled={loading || !input.trim()} className="h-10 rounded-xl bg-violet-600 px-5 text-white hover:bg-violet-500">
              {loading ? <><Loader2 className="animate-spin" />{t('input.loading')}</> : <>{t('input.go')}<Arrow /></>}
            </Button>
          </div>

          <div className="flex min-h-5 flex-wrap items-center justify-between gap-2 px-1 text-xs text-white/40">
            <span>{platform && platform !== 'other' ? t('detected', { p: PLATFORM_NAMES[platform] }) : provider === 'auto' ? t('provider.autoHint') : t(PROVIDERS.find((p) => p.id === provider)?.hint ?? '')}</span>
            {provider !== settings.provider && (
              <button type="button" onClick={() => update({ provider })} className="cursor-pointer text-violet-300 hover:underline">{t('provider.setDefault')}</button>
            )}
          </div>
        </form>

        <div aria-live="polite" className="flex flex-col gap-4">
          {loading && <ResultSkeleton />}
          {error && !loading && (
            <div className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div className="flex-1">
                <p>{t(error)}</p>
                {(error === 'err.needsCobalt' || error === 'err.cobaltMissing' || error === 'err.cobaltAuth') && (
                  <button type="button" onClick={() => setShowSettings(true)} className="mt-2 cursor-pointer text-violet-300 hover:underline">{t('settings')}</button>
                )}
              </div>
            </div>
          )}
          {outcome && !loading && <MediaCard key={outcome.result.id ?? outcome.result.items[0]?.url} result={outcome.result} template={settings.nameTemplate} failedNote={failedNote} t={t} />}
        </div>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-medium text-white/70">{t('history')}</h2>
            {history.list.length > 0 && (
              <button type="button" onClick={history.clear} className="inline-flex cursor-pointer items-center gap-1 text-xs text-white/40 hover:text-white">
                <Trash2 className="size-3.5" /> {t('history.clear')}
              </button>
            )}
          </div>
          {history.list.length === 0 ? (
            <p className="text-xs text-white/30">{t('history.empty')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
              {history.list.map((h) => (
                <li key={h.url}>
                  <button type="button" onClick={() => { setInput(h.url); run(h.url, provider); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-start hover:bg-white/5">
                    {h.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.thumbnail} alt="" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-lg bg-white/5 object-cover" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
                    ) : (
                      <span className="size-10 shrink-0 rounded-lg bg-white/5" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-white/80" dir="auto">{h.title || h.url}</span>
                      <span className="block truncate text-xs text-white/40">{PLATFORM_NAMES[h.platform]}{h.author ? ` · @${h.author}` : ''}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <SettingsDialog open={showSettings} onClose={() => setShowSettings(false)} settings={settings} update={update} t={t} />
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex gap-4">
        <div className="size-20 rounded-xl bg-white/10 sm:size-24" />
        <div className="flex flex-1 flex-col gap-2 pt-1">
          <div className="h-3 w-1/3 rounded bg-white/10" />
          <div className="h-3 w-full rounded bg-white/10" />
          <div className="h-3 w-2/3 rounded bg-white/10" />
        </div>
      </div>
      <div className="mt-4 h-10 rounded-xl bg-white/10" />
    </div>
  );
}
