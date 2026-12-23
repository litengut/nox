import type { Note } from "@nox/core/notes";
import type { SpacesState } from "@nox/core/spaces";
import type { NoteChanges, Preferences, PropertyConfig, PropertyMigration } from "@nox/library/types";

/**
 * The demo's library, in place of the desktop app's folder of files: notes,
 * spaces and properties in IndexedDB, preferences in localStorage (the app
 * reads those synchronously). Nothing leaves the browser.
 */

const databaseName = "nox-demo";
/** Also read by the boot script in vite/pages.ts. */
const preferencesKey = "nox-demo:preferences";
const resetKey = "nox-demo:reset";

export type LibraryContent = {
  notes: Note[];
  spaces: SpacesState;
  properties: PropertyConfig;
};

const done = (transaction: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = transaction.onerror = () =>
      reject(transaction.error ?? new Error("The browser could not save the notes."));
  });

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function openDatabase() {
  const request = indexedDB.open(databaseName, 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore("notes", { keyPath: "id" });
    request.result.createObjectStore("settings");
  };
  return result(request);
}

export async function openStorage() {
  const database = await openDatabase();

  /** Runs `change` in one transaction: all of it is saved, or none. */
  function write(change: (notes: IDBObjectStore, settings: IDBObjectStore) => void | Promise<void>) {
    const transaction = database.transaction(["notes", "settings"], "readwrite");
    const saved = done(transaction);
    void change(transaction.objectStore("notes"), transaction.objectStore("settings"));
    return saved;
  }
  const setting = <T>(key: string) =>
    result<T | undefined>(database.transaction("settings").objectStore("settings").get(key));

  return {
    /** False until `replace` filled the library once. An emptied library stays empty. */
    filled: async () => (await setting("spaces")) !== undefined,
    replace: (content: LibraryContent) =>
      write((notes, settings) => {
        notes.clear();
        for (const note of content.notes) notes.put(note);
        settings.put(content.spaces, "spaces");
        settings.put(content.properties, "properties");
      }),

    notes: () => result<Note[]>(database.transaction("notes").objectStore("notes").getAll()),
    saveNotes: (all: Note[]) =>
      write((notes) => {
        notes.clear();
        for (const note of all) notes.put(note);
      }),
    saveChanges: ({ upserts, removed }: NoteChanges) =>
      write((notes) => {
        for (const note of upserts) notes.put(note);
        for (const id of removed) notes.delete(id);
      }),

    spaces: () => setting<SpacesState>("spaces"),
    saveSpaces: (spaces: SpacesState) => write((_, settings) => void settings.put(spaces, "spaces")),

    properties: () => setting<PropertyConfig>("properties"),
    saveProperties: (config: PropertyConfig) =>
      write((_, settings) => void settings.put(config, "properties")),
    migrateProperties: ({ config, notes: changed }: PropertyMigration) =>
      write(async (notes, settings) => {
        settings.put(config, "properties");
        for (const { id, properties } of changed) {
          const note = await result<Note | undefined>(notes.get(id));
          if (note) notes.put({ ...note, properties });
        }
      }),
  };
}

export type Storage = Awaited<ReturnType<typeof openStorage>>;

export function loadPreferences(): Preferences | null {
  try {
    return JSON.parse(localStorage.getItem(preferencesKey) ?? "null") as Preferences | null;
  } catch {
    return null;
  }
}

export function savePreferences(preferences: Preferences) {
  localStorage.setItem(preferencesKey, JSON.stringify(preferences));
}

/** Starts over with the sample notes. The reload clears, because the app saves once more as it closes. */
export function resetDemo() {
  localStorage.setItem(resetKey, "1");
  location.reload();
}

/** Forgets preferences and window state if `resetDemo` asked for it, and says so. Run before the app loads. */
export function clearIfReset() {
  if (localStorage.getItem(resetKey) === null) return false;
  for (const storage of [localStorage, sessionStorage])
    for (const key of Object.keys(storage)) if (key.startsWith("nox")) storage.removeItem(key);
  return true;
}
