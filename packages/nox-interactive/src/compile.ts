import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { createCompiler } from "./compiler";

export { classCandidates } from "./compiler";
export type { CompileRequest, CompileResult } from "./compiler";

/** Resolves from this package (or, once bundled, from the app that bundles it), where Babel 8 lives. */
const require = createRequire(import.meta.url);

/** Compiles interactive notes in Node (the desktop app's main process). See compiler.ts. */
export const compileInteractive = createCompiler({
  typescriptPreset: require.resolve("@babel/preset-typescript"),
  solidPlugin: require.resolve("@solidjs/babel-plugin"),
  stylesheetBase: path.dirname(require.resolve("tailwindcss/package.json")),
  async loadStylesheet(id, base) {
    const file = id.startsWith(".")
      ? path.resolve(base, id)
      : require.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id);
    return {
      path: file,
      base: path.dirname(file),
      content: await fs.readFile(file, "utf8"),
    };
  },
});
