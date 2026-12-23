import type { NoxBridge } from "@nox/app/bridge";
import type { PdfExportRequest, PdfExportResult } from "@nox/ext-pdf/types";
import { compile } from "./compile";
import { printPdf } from "./printPdf";
import { loadPreferences, savePreferences, type Storage } from "./storage";

const claudeUnavailable =
  "Claude isn't part of the web demo: it uses the Claude Code sign-in on your computer. Install the Nox desktop app to chat about your notes.";

const unavailable = (what: string) => () =>
  Promise.reject(new Error(`${what} needs the Nox desktop app.`));
const nothingToListenTo = () => () => {};

/**
 * The bridge the desktop app gets from its preload script, answered inside
 * the page. Features that need the computer fail with a message that says so.
 */
export function createDemoBridge(storage: Storage): NoxBridge {
  return {
    load: () => storage.notes(),
    migrateNotes: async () => ({ total: (await storage.notes()).length, migrated: 0, failed: 0 }),
    save: (notes) => storage.saveNotes(notes),
    saveChanges: (changes) => storage.saveChanges(changes),
    loadSpaces: async () => (await storage.spaces()) ?? null,
    saveSpaces: (spaces) => storage.saveSpaces(spaces),
    migrateProperties: (migration) => storage.migrateProperties(migration),
    loadPropertyConfig: async () => {
      const config = await storage.properties();
      return config ? JSON.stringify(config) : null;
    },
    savePropertyConfig: (config) => storage.saveProperties(config),
    loadPreferencesSync: loadPreferences,
    savePreferences: async (preferences) => savePreferences(preferences),

    libraryFolder: async () => "This browser",
    chooseLibraryFolder: unavailable("Choosing a notes folder"),
    revealLibraryFolder: unavailable("Showing the notes folder"),
    revealLogs: unavailable("The log file"),
    // The browser's console already has everything the app would log.
    log: () => {},

    interactive: {
      compile,
      // Only the assistant's tools call these.
      writeAsset: unavailable("Adding files to an interactive note"),
      removeAsset: unavailable("Removing files from an interactive note"),
      docs: unavailable("The assistant's documentation"),
      capture: unavailable("Taking a screenshot of a note"),
    },

    ext: {
      invoke: (id, method, ...args): Promise<PdfExportResult> =>
        id === "pdf" && method === "export"
          ? printPdf(args[0] as PdfExportRequest)
          : unavailable("This")(),
      on: nothingToListenTo,
    },

    agent: () => Promise.reject(new Error(claudeUnavailable)),
    index: () => Promise.reject(new Error(claudeUnavailable)),
    stopAgent: () => {},
    onAgentEvent: nothingToListenTo,
    onTool: nothingToListenTo,
    reply: () => {},

    // Search falls back to matching text while no model is ready.
    semantic: {
      status: async () => ({
        model: "",
        ready: false,
        notes: 0,
        chunks: 0,
        error: "Semantic search needs the Nox desktop app.",
      }),
      plan: async () => ({ missing: [], changed: false }),
      embed: async () => {},
      search: async () => [],
      pull: unavailable("Semantic search"),
      onPullProgress: nothingToListenTo,
      clear: async () => {},
    },
  };
}
