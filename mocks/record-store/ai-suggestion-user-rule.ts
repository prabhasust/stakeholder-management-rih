// RS-28a for a signed-in user (F-020): a user token never creates, changes or deletes an AI Suggestion log row, whatever the
// role. Its own small file so `operations.ts` can use it without importing the writer's rules, which import the change set.
import { forbiddenReply, type Reply } from "./reply";
import type { RecordStore } from "./store";

export const AI_SUGGESTIONS = "srih_aisuggestions";

/** The refusal, with one security event (RS-28e) holding the row id, the rule id and the time; nothing for any other table. */
export function refuseUserWriteOfLog(store: RecordStore, entitySet: string, rowId: string): Reply | undefined {
  if (entitySet !== AI_SUGGESTIONS) return undefined;
  store.raiseSecurityEvent(rowId, "RS-28a");
  return forbiddenReply("SRIH:RS-28a Only the AI Suggestion log writer writes this table.");
}
