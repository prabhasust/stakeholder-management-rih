// The waiting rows of kept files that did not fit in the confirm's change set (data-model §9.2). Each set creates up to
// 59 rows and takes their keys off the remainder row in one write, so a file is never lost or listed twice. Storing the
// files, and trying again, are not built yet (T055, T056).
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { withAttachmentLock } from "./capture-locks";
import type { FollowUp } from "./confirm-writes";

/**
 * Writes the follow-up change sets in order. A set that fails ends the work: the confirm has already happened, and the
 * remainder row still names what is owed.
 * @param remainder the remainder row as the confirm change set left it
 */
export function writeFollowUps(reader: RegisterReader, remainder: { id: string; version: string }, followUps: FollowUp[]): Promise<void> {
  return withAttachmentLock(reader.request.caller.objectId, async () => {
    let { version } = remainder;
    for (const { references, keysLeft } of followUps) {
      const update: ChangeSetWrite = {
        action: "update", table: "waiting-attachment", id: remainder.id, version,
        changes: keysLeft ? { pendingFileKeys: keysLeft } : { pendingFileKeys: null, state: "archived" },
      };
      const written = await withChangeLogged(reader.request, {
        operation: "confirmCaptureItem", action: "edit", storeTable: storeTableOf("waiting-attachment"), id: remainder.id,
        call: () => reader.applyChangeSet([...references, update]),
      });
      if (written.status === "failure") return;
      version = written.value.written[written.value.written.length - 1].version;
    }
  });
}
