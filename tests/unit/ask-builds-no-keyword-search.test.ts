// F-028 FR-027 (spec cites "NFR-30" and "NFR-34", traced from FS-ASK-01; NFR-DAT-10 against D7 is open, OI-01).
// FR-027 is a prohibition: F-028 meets "by meaning" through the Ask pane only, and builds no index and no keyword
// global search (a proposal, P-04, gives keyword search to F-051). A prohibition is tested by what a caller can reach:
// the Ask pane's two routes are the only ones F-028 adds, and the pane's client calls only the assistant routes.
// Synthetic data only.
import { describe, expect, it, vi } from "vitest";
import { createAskClient } from "../../apps/web/src/features/ask/api/ask-client";
import { loadContractFile } from "../support/contract-shape";

const paths = (file: string): string[] => Object.keys((loadContractFile(file) as { paths: Record<string, unknown> }).paths);

describe("NFR-30 and NFR-34: F-028 builds no index and no keyword search (FR-027)", () => {
  it("the Ask pane contract adds the suggested-questions route and nothing that searches or indexes", () => {
    const added = paths("specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml");
    expect(added).toEqual(["/api/v1/assistant/suggested-questions"]);
  });

  it("no assistant route is a search or index route", () => {
    const routes = [
      ...paths("specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml"),
      ...paths("specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml"),
    ];
    expect(routes.filter((route) => /search|index/i.test(route))).toEqual([]);
  });

  it("the pane's client calls only the question route and the suggested-questions route", async () => {
    const send = vi.fn(async () => ({ status: 200, body: { questions: [] }, retryAfterSeconds: undefined }));
    const client = createAskClient({ send, getSignedInUser: vi.fn() });
    await client.askQuestion("Who owns the water plan?");
    await client.getSuggestedQuestions();
    const called = (send.mock.calls as unknown as Array<[{ path: string }]>).map(([request]) => request.path).sort();
    expect(called).toEqual(["/api/v1/assistant/questions", "/api/v1/assistant/suggested-questions"]);
  });
});
