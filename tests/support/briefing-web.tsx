// F-030 T030: what the web component tests share. The replies are those the started system gave, recorded by
// `tests/integration/briefing-web-replies.test.ts`; a test may change one value of a copy (a status, a flag, one line's words) to reach a
// state the key holds no pack for, and says so. The client is a fake that answers from those replies and counts its calls.
import { readFileSync } from "node:fs";
import type { BriefingClient, BriefingPack } from "../../apps/web/src/features/briefings/api/briefing-client";

export interface RecordedReplies { rich: BriefingPack; forRole: BriefingPack; shortened: BriefingPack; empty: BriefingPack }

export const recordedReplies = (): RecordedReplies => JSON.parse(readFileSync("tests/fixtures/briefing-web/replies.json", "utf8")) as RecordedReplies;

export interface FakeBriefing {
  client: BriefingClient;
  calls: string[];
}

/** A client whose generate gives `pack`, and whose other doors give what `over` says (else a plain refusal of the call). */
export function fakeClient(pack: BriefingPack, over: Partial<BriefingClient> = {}): FakeBriefing {
  const calls: string[] = [];
  const note = <Args extends unknown[], Result>(name: string, run: (...args: Args) => Promise<Result>) => (...args: Args) => { calls.push(name); return run(...args); };
  const client: BriefingClient = {
    generate: note("generate", async () => pack),
    listMeetings: note("listMeetings", async () => ({ state: "switched-off" as const, meetings: [] })),
    listIssues: note("listIssues", async () => ({ issues: [] })),
    markReviewed: note("markReviewed", async () => ({ ...pack, status: "reviewed" as const, reviewedBy: "A reviewer", reviewedOn: "2026-12-16" })),
    actOnAiLine: note("actOnAiLine", async () => pack),
    exportPack: note("exportPack", async () => ({ blob: new Blob(["x"]), fileName: "briefing.docx" })),
    ...over,
  };
  return { client, calls };
}

export const linesOf = (pack: BriefingPack) => pack.sections.flatMap((section) => section.lines);
