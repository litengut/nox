import { extensionBridge } from "@nox/core/extensions";
import type { RecapApi } from "./types";

/** Calls Daily recap's main-process handlers. */
export const recapApi = extensionBridge<RecapApi>("recap");
