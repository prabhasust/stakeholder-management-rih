// Pasted or typed notes as one capture item (FR-025, FR-042, FR-043; data-model §2). The text is kept only in the
// column-secured `noteText`: the item's title and its other fields never hold a word of it. A note has no source to
// read, so it has no reference, no people and no shared identity.
import { randomUUID } from "node:crypto";
import { createSuccessResult, type ConnectorResult } from "../../../../connectors/shared/result";
import { captureAccessOf } from "./capture-access";
import { withCaptureChangeRecorded, type CaptureRecording } from "./capture-logging";
import { fitProposedFields } from "./fit-to-column";

const NOTE_TITLE = "Pasted notes";

/** Creates the item and gives its id. The caller has already decided that the user may add notes. */
export async function addNotes(recording: CaptureRecording, text: string): Promise<ConnectorResult<string>> {
  const { reader, now } = recording;
  const user = await reader.user();
  const access = captureAccessOf(user);
  const itemId = randomUUID();
  const fields = {
    sourceType: "note" as const, sourceReference: "", status: "new" as const, user: user.hubUserId, proposedMatches: "",
    proposedSummaryAndFields: fitProposedFields({
      origin: "saved", title: NOTE_TITLE, interactionType: null, occurredAt: now.toISOString(), endsAt: null, attachments: [],
    }),
    noteText: text,
    ...access,
  };
  const created = await withCaptureChangeRecorded(recording, {
    step: "created", action: "create", itemId, ...access,
    call: () => reader.request.store.createRecord("capture-item", fields, itemId),
  });
  return created.status === "failure" ? created : createSuccessResult({ operation: "addNotes", value: itemId });
}
