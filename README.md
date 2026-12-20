# Calvary Bible — Calvary AG Church, Hoskote

Standalone installable PWA Bible app in **English + Kannada**
(ಕ್ಯಾಲ್ವರಿ ಎಜಿ ಚರ್ಚ್, ಹೊಸಕೋಟೆ). Plain static files — no build step,
relative paths only, suitable for GitHub Pages or any static host.

## Features

- Select **Book** (all 66, English + Kannada names, searchable, Old/New Testament)
  → **Chapter** → **Verse line**
- Every verse in English + Kannada together, with Both / English-only /
  Kannada-only toggle and text-size controls
- Previous / next chapter (crosses book boundaries)
- Tap a verse to copy it for WhatsApp
- Typed search: `Luke 19:10`, `Luka 19/10`, `ಲೂಕ 19:10`, `1 John 1:9`,
  `Psalm 119:105`
- Voice search via the browser SpeechRecognition API (`en-IN` / `kn-IN`),
  e.g. “John chapter 10 verse 11”. Where unsupported (e.g. iPhone Safari)
  the mic is disabled with an explanatory note; typing/selection still work
- Installable: web app manifest + service worker + `beforeinstallprompt`
  handling, with Add to Home Screen instructions for iOS/Android
- Opened chapters are cached (service worker Cache Storage + localStorage),
  so they can be re-read offline; offline/retry message when a chapter
  cannot be loaded

## Scripture source

Fetched at runtime from the Free Use Bible API (bible.helloao.org):

- English: `ENGWEBP` — World English Bible (public domain)
- Kannada: `kan_irv` — Indian Revised Version (IRV) 2019,
  © Bridge Connectivity Solutions, via eBible.org

Attribution is shown in the app footer.

## Publish on GitHub Pages

1. Create a new **public** GitHub repository, e.g. `calvary-bible`.
2. Upload **all files in this folder** (including `icons/` and `.nojekyll`)
   to the repository root — via github.com → *Add file → Upload files*,
   or with git:
   ```bash
   git init && git add . && git commit -m "Calvary Bible PWA"
   git branch -M main
   git remote add origin https://github.com/<username>/calvary-bible.git
   git push -u origin main
   ```
3. In the repo: **Settings → Pages → Build and deployment**:
   Source = *Deploy from a branch*, Branch = `main`, folder = `/ (root)`, Save.
4. After a minute the app is live at
   `https://<username>.github.io/calvary-bible/`
5. Share that link on WhatsApp. Anyone can open it in a browser (no
   sign-in) and install it / Add to Home Screen.

Notes: GitHub Pages serves over HTTPS, which the service worker, install
prompt and microphone (voice search) require. To update the app later,
upload the changed files again; bump the cache names in `sw.js`
(`calvary-bible-shell-v1` → `v2`) so phones pick up the new version.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```
