// One change sent to a commitment door, answered in the screen's own words (F-021 FR-034, NFR-UX-10). For a place that has no
// dialog of its own: a picker that shows a refusal beside its choice, or a menu action such as Restore or Reopen. The change
// is made with the version just read, so a commitment someone else changed is refused and nothing is changed.
import type { ProblemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import type { CommitmentClient, CommitmentWrite } from "./commitment-client";
import { commitmentSaveMessage, type CommitmentSaveSituation, type CommitmentWriteDoor } from "./commitment-messages";

export type Sent = { ok: true; reply: unknown } | { ok: false; lines: string[]; action: ProblemMessage["action"] };

export async function sendInWords(
  client: CommitmentClient, write: CommitmentWrite, door: CommitmentWriteDoor, situation?: CommitmentSaveSituation,
): Promise<Sent> {
  try {
    return { ok: true, reply: await client.sendWrite(crypto.randomUUID(), write) };
  } catch (problem) {
    const failure = problem instanceof RecordsProblem ? { kind: problem.kind, field: problem.field } : { kind: "unavailable" as const };
    const message = commitmentSaveMessage(failure, door, situation);
    return { ok: false, lines: message.lines, action: message.action };
  }
}
