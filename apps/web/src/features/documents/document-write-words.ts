// F-024 (contracts/document-screens-ui.md, Messages): the words a document dialog shows when a write does not go through.
// A document refusal (400) carries its own message words (M-07 to M-19 and the others of the table); every other
// problem (403, 404, 412, 429, 503) uses F-013's save words unchanged.
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";

export function writeProblemWords(problem: unknown): string {
  const found = problem instanceof RecordsProblem ? problem : new RecordsProblem("unavailable");
  const ownWords = found.kind === "bad_request" ? found.detail : undefined;
  return ownWords ?? problemMessage(found.kind, "save").lines.join(" ");
}
