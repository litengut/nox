import { createDemoBridge } from "./bridge";
import { sampleLibrary } from "./library";
import { clearIfReset, loadPreferences, openStorage, savePreferences } from "./storage";

/** Fills the library on the first visit, provides the bridge, then loads the app, which claims it. */
async function start() {
  const reset = clearIfReset();
  const storage = await openStorage();
  if (reset || !(await storage.filled())) await storage.replace(sampleLibrary(Date.now()));
  if (!loadPreferences())
    savePreferences({
      appearance: matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark",
      // There is no assistant here to run these in the background.
      autoIndex: false,
      autoTag: false,
    });

  // Handed out once, like the preload script does.
  let bridge: ReturnType<typeof createDemoBridge> | null = createDemoBridge(storage);
  window.noxClaim = () => {
    const claimed = bridge;
    bridge = null;
    return claimed;
  };
  // Excalidraw looks for root-relative font URLs, which only the dev server uses, on its CDN otherwise.
  if (import.meta.env.DEV) window.EXCALIDRAW_ASSET_PATH = "/";
  await import("./app");
}

start().catch((error) => {
  console.error(error);
  const message = document.createElement("p");
  message.style.cssText = "margin:20vh auto;max-width:28rem;padding:0 1rem;font:15px/1.5 system-ui;text-align:center";
  message.textContent =
    "The Nox demo keeps its notes in this browser's storage, and could not open it. Allow site data for this page, or leave private browsing, then reload.";
  document.getElementById("root")!.replaceChildren(message);
});
