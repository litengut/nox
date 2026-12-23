import { resolve } from "node:path";
import { defineConfig } from "vite";
import { noxViteConfig } from "../../packages/nox/vite/config";
import { devServer } from "../../packages/nox/vite/devServer";
import { demoPages } from "./vite/pages";

/** The sandboxed iframe of interactive notes has no origin, so it loads the app's scripts through CORS. */
const headers = { "Access-Control-Allow-Origin": "*" };

export default defineConfig(({ mode }) => ({
  ...noxViteConfig({
    mode,
    outDir: resolve(import.meta.dirname, "dist"),
    portableOutDir: resolve(import.meta.dirname, "dist-portable"),
    target: "es2023",
    plugins: [demoPages(), devServer()],
  }),
  server: { host: "127.0.0.1", port: 5180 },
  preview: { host: "127.0.0.1", port: 5181, headers },
}));
