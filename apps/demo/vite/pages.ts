import { createHash } from "node:crypto";
import { resolve } from "node:path";
import type { Plugin } from "vite";

const entry = resolve(import.meta.dirname, "../src/main.ts");

/**
 * What public/boot.js needs for the first paint. The desktop app's preload
 * script provides it; here it comes from the preferences the demo saved
 * (`preferencesKey` in src/storage.ts), or the system's color scheme.
 */
const boot =
  `try{const p=JSON.parse(localStorage.getItem("nox-demo:preferences"))??{};` +
  `window.noxBoot={appearance:p.appearance??(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"),windowTint:p.windowTint}}catch{}`;
const bootHash = `'sha256-${createHash("sha256").update(boot).digest("base64")}'`;

/** Replaces exactly one occurrence, so a change to the shared pages can't silently break the demo. */
function replace(html: string, from: string, to: string) {
  if (html.split(from).length !== 2)
    throw new Error(`apps/demo expected to find this once in the page: ${from}`);
  return html.replace(from, () => to);
}

/**
 * Turns the app's shared pages (packages/nox) into the demo's: index.html
 * starts src/main.ts, which provides a bridge in place of Electron's preload
 * script, and sandbox.html loads its scripts from wherever it is hosted.
 */
export function demoPages(): Plugin {
  return {
    name: "nox-demo-pages",
    config: () => ({
      // The title bar names the demo's branch otherwise.
      define: { "import.meta.env.VITE_NOX_BRANCH": '""' },
      // Babel's browser build still imports two of Node's modules.
      resolve: {
        alias: [
          { find: /^node:path$/, replacement: "path-browserify" },
          { find: /^assert$/, replacement: resolve(import.meta.dirname, "assert.cjs") },
        ],
      },
      // The compiler worker loads Babel in a separate chunk.
      worker: { format: "es" },
    }),
    generateBundle() {
      // The sandboxed iframe of interactive notes has no origin, so it loads
      // the app's scripts through CORS. Asset names contain a hash, so
      // browsers can keep them. Netlify and Cloudflare read this file.
      this.emitFile({
        type: "asset",
        fileName: "_headers",
        source:
          "/*\n  Access-Control-Allow-Origin: *\n" +
          "/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n",
      });
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, { path, server }) {
        if (path.endsWith("/sandbox.html"))
          // In development, devServer() replaces nox://app itself.
          return server ? html : html.replaceAll("nox://app", "'self'");
        let page = replace(html, "script-src 'self'", `script-src 'self' ${bootHash}`);
        page = replace(
          page,
          '<script src="./boot.js"></script>',
          `<script>${boot}</script>\n    <script src="./boot.js"></script>`,
        );
        return replace(page, "./src/renderer.tsx", server ? `/@fs${entry}` : "../../apps/demo/src/main.ts");
      },
    },
  };
}
