// F-028 (NFR-PERF-02 as F-010 set it): the app holds an Ask client from sign-in, but the real client's code is fetched
// only on first use. What a caller sees must be the same as with the real client: the same request, the same reply.
// Synthetic data only.
import { describe, expect, it, vi } from "vitest";
import { createLazyAskClient } from "../../apps/web/src/features/ask/api/lazy-ask-client";

function bffReplying(status: number, body: unknown) {
  const send = vi.fn(async () => ({ status, body, retryAfterSeconds: undefined }));
  return { send, getSignedInUser: vi.fn() };
}

describe("the lazily loaded Ask client", () => {
  it("sends the question to the assistant route as the real client does, with nothing else in the body", async () => {
    const bff = bffReplying(200, { outcome: "answer" });
    const result = await createLazyAskClient(bff).askQuestion("Who owns the water plan?");
    expect(result).toMatchObject({ kind: "body", body: { outcome: "answer" } });
    expect(bff.send).toHaveBeenCalledTimes(1);
    expect(bff.send).toHaveBeenCalledWith(expect.objectContaining({
      method: "POST", path: "/api/v1/assistant/questions", body: { question: "Who owns the water plan?" },
    }));
  });

  it("gives the suggested questions, and an empty list when the reply is not a list of text", async () => {
    expect(await createLazyAskClient(bffReplying(200, { questions: ["a", "b"] })).getSuggestedQuestions()).toEqual(["a", "b"]);
    expect(await createLazyAskClient(bffReplying(200, { questions: [1] })).getSuggestedQuestions()).toEqual([]);
    expect(await createLazyAskClient(bffReplying(503, {})).getSuggestedQuestions()).toEqual([]);
  });

  it("makes one client for many calls", async () => {
    const bff = bffReplying(200, { questions: [] });
    const client = createLazyAskClient(bff);
    await Promise.all([client.getSuggestedQuestions(), client.getSuggestedQuestions(), client.askQuestion("q")]);
    expect(bff.send).toHaveBeenCalledTimes(3);
  });
});
