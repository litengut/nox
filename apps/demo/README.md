# Web demo

Nox in a browser tab, with sample notes and no server. It runs the same UI as the desktop app (`packages/nox`) on a bridge that keeps notes in the page.

```sh
bun run demo          # http://127.0.0.1:5180
bun run demo:build    # static site in apps/demo/dist
bun run demo:preview  # serve that build on http://127.0.0.1:5181
```

## What works

Canvas, Markdown and interactive notes, live blocks, properties, search, spaces, the graph, and PDF import. **Export as PDF** opens the browser's print dialog.

Left out: Claude, Git sync, OneNote, Instagram, maps, publishing and semantic search. They need the desktop app's main process. `src/extensions.ts` lists the extensions the demo loads.

Browsers keep ⌘N and ⌘⇧N for themselves, so the demo adds **⌘⌥N** (canvas) and **⌘⌥⇧N** (Markdown). Use Ctrl in place of ⌘ on Windows and Linux.

## Where notes are kept

Notes, spaces and properties are in IndexedDB (`nox-demo`), and preferences are in localStorage. Nothing is uploaded. **Settings → Web demo → Reset demo** starts again with the samples in `src/library`. Two open tabs don't see each other's changes, and the last one to save a note wins.

## Hosting

The public demo is at <https://nox-demo.litengut.workers.dev>, on Cloudflare Workers static assets (`wrangler.jsonc`). To publish a new version, sign in once with `wrangler login`, then run:

```sh
bun run demo:deploy
```

The build works on any static host with HTTPS, at the root or in a subfolder. Interactive notes run in a sandboxed iframe without an origin, so the host must send `Access-Control-Allow-Origin: *`. The build includes a `_headers` file that does this on Cloudflare and Netlify. Set the header yourself on other hosts, or live blocks and interactive notes stay blank.

## How it fits together

- `src/main.ts` fills the library on the first visit, provides `window.noxClaim`, then loads the app.
- `src/bridge.ts` implements `NoxBridge`. Desktop-only methods fail with a message that says so.
- `src/compile.worker.ts` compiles interactive notes in a worker, with the same compiler the desktop app runs in Node.
- `vite/pages.ts` adapts `packages/nox`'s `index.html` and `sandbox.html`.
