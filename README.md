# Social Downloader

Download videos, photos and audio from TikTok, X, YouTube and Instagram. Everything runs in the browser: the page calls the
download services directly, so there is no backend to scale or rate-limit.

## How it works

1. The user pastes a link (or shares it to the installed PWA; `/?url=…` also works).
2. The platform is detected from the link, and the chosen **service** is called from the browser:

   | Service | Sites | Notes |
   |---|---|---|
   | Auto (default) | all | Tries the best service per site and falls back if one fails |
   | TikWM | TikTok | No watermark, HD, photo slideshows, audio |
   | FxTwitter | X | Best quality video, photos, GIFs |
   | VxTwitter | X | Backup for FxTwitter |
   | Cobalt | YouTube, Instagram, more | Needs the user's own instance URL (and optional API key) in Settings |

3. Files are streamed into the browser and saved with a readable, unique name:
   `{platform}_{author}_{title}_{id}.ext` (photos in one post get `_1`, `_2`, …). The pattern can be changed in Settings.

Settings, the default service and recent links are kept in `localStorage`.

## Code map

- `src/lib/providers/*`: one file per service, plus `index.ts` (registry + Auto fallback chain)
- `src/lib/filename.ts`: safe file names
- `src/lib/download.ts`: blob download with progress (falls back to opening the link)
- `src/lib/i18n.ts`: Arabic (default) and English strings
- `src/app/page.tsx`, `src/components/*`: UI

## Develop

```bash
pnpm install
pnpm dev
```

Deploys happen by pushing to `master` (Homebase builds the image and Coolify pulls it).
