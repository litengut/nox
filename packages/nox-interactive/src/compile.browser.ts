/// <reference path="./solidPlugin.d.ts" />
import typescriptPreset from "@babel/preset-typescript";
import solidPlugin from "@solidjs/babel-plugin";
import theme from "tailwindcss/theme.css?raw";
import utilities from "tailwindcss/utilities.css?raw";
import { createCompiler } from "./compiler";

export type { CompileRequest, CompileResult } from "./compiler";

/** The stylesheets `compiler.ts` imports, by id. */
const stylesheets: Record<string, string> = {
  "tailwindcss/theme.css": theme,
  "tailwindcss/utilities.css": utilities,
};

/**
 * Compiles interactive notes in a browser, for apps without a Node process
 * (apps/demo). It is large (Babel and Tailwind), so load it on first use.
 */
export const compileInteractive = createCompiler({
  typescriptPreset,
  solidPlugin,
  stylesheetBase: "/",
  async loadStylesheet(id) {
    const content = stylesheets[id];
    if (content === undefined) throw new Error(`Unknown stylesheet ${id}.`);
    return { path: id, base: "/", content };
  },
});
