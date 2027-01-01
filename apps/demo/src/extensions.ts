import "@nox/app/register";
import { agentExtension } from "@nox/agent/extension";
import { appSettingsSections, settingsExtension } from "@nox/app/settings";
import { canvasExtension } from "@nox/canvas/extension";
import { checkExtensions } from "@nox/core/extensions";
import { graphExtension } from "@nox/ext-graph/extension";
import { pdfExtension } from "@nox/ext-pdf/extension";
import { interactiveExtension } from "@nox/interactive/extension";
import { propertyTypesExtension } from "@nox/property-types";
import { queryExtension } from "@nox/query/extension";
import { sidebarExtension } from "@nox/sidebar/extension";
import { workbenchExtension } from "@nox/store/workbench";
import { workspaceExtension } from "@nox/workspace/extension";
import { demoExtension } from "./demoExtension";

/** Settings that only make sense with a notes folder or a signed-in assistant. */
const desktopSections = new Set(["storage", "claude", "external-agents"]);

/**
 * The extensions of the desktop app (packages/nox/src/extensions.ts) that work
 * in a browser. Daily recap, Git, Instagram, Map, OneNote and Publishing need its main process.
 */
export const extensions = checkExtensions([
  workbenchExtension,
  propertyTypesExtension,
  settingsExtension(appSettingsSections.filter(({ id }) => !desktopSections.has(id))),
  queryExtension,
  workspaceExtension,
  canvasExtension,
  interactiveExtension,
  sidebarExtension,
  agentExtension,
  graphExtension,
  pdfExtension,
  demoExtension,
] as const);

declare module "@nox/core/register" {
  interface Register {
    extensions: typeof extensions;
  }
}
