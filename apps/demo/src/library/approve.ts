import { hasSavedApproval, trustSource } from "@nox/interactive/renderer/trust";
import { blockScope, findSolidFences } from "@nox/interactive/blocks/fence";
import { componentTrustKey } from "@nox/interactive/components/library";
import { isKind, noteTitle } from "@nox/core/notes";
import { prop } from "@nox/core/properties";
import { sampleNotes } from "./notes";

/**
 * Lets the code of the sample notes run without a review: it ships with the
 * demo. Approvals cover exactly this code, and one already saved (the user
 * edited a sample) stays as it is.
 */
export function approveSamples() {
  const approve = (...[scope, source, permissions]: Parameters<typeof trustSource>) => {
    if (!hasSavedApproval(scope)) void trustSource(scope, source, permissions);
  };
  for (const note of sampleNotes(0)) {
    if (isKind(note, "interactive")) {
      approve(note.id, note.source, prop(note, "interactive:permissions"));
      if (note.meta.component) approve(componentTrustKey(noteTitle(note)), note.source);
    } else if (isKind(note, "markdown")) {
      for (const fence of findSolidFences(note.text)) approve(blockScope(note.id, fence.key), fence.source);
    }
  }
}
