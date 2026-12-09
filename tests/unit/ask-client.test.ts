// F-028 (FR-002, FR-003, FR-015): what the Ask client sends and what it gives back, over the shared backend client's
// `send`. The same behaviour a caller saw through the earlier lazy wrapper, now tested on the client itself, because the
// pane builds the client when it first opens (F-010 NFR-PERF-02). Synthetic data only.
import { describe, expect, it, vi } from "vitest";
import { createAskClient } from "../../apps/web/src/features/ask/api/ask-client";

function bffReplying(status: number, body: unknown) {
  const send = vi.fn(async () => ({ status, body, retryAfterSeconds: undefined }));
  return { send, getSignedInUser: vi.fn() };
}

describe("the Ask client", () => {
  it("sends the question to the assistant route, with nothing else in the body", async () => {
    const bff = bffReplying(200, { outcome: "answer" });
    const result = await createAskClient(bff).askQuestion("Who owns the water plan?");
    expect(result).toMatchObject({ kind: "body", body: { outcome: "answer" } });
    expect(bff.send).toHaveBeenCalledTimes(1);
    expect(bff.send).toHaveBeenCalledWith(expect.objectContaining({
      method: "POST", path: "/api/v1/assistant/questions", body: { question: "Who owns the water plan?" },
    }));
  });

  it("gives the suggested questions, and an empty list when the reply is not a list of text", async () => {
    expect(await createAskClient(bffReplying(200, { questions: ["a", "b"] })).getSuggestedQuestions()).toEqual(["a", "b"]);
    expect(await createAskClient(bffReplying(200, { questions: [1] })).getSuggestedQuestions()).toEqual([]);
    expect(await createAskClient(bffReplying(503, {})).getSuggestedQuestions()).toEqual([]);
  });
});
