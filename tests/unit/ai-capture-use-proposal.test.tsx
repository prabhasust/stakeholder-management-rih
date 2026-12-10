// F-020 T039 (FR-008, DEC-F020-03; UI contract section 3): how the review screen asks for the AI proposal, and which parts
// of the original it highlights. The browser run of the same screen is tests/e2e/ai-capture-label.spec.ts; these run with
// no browser, so the polling rules and the span rules are observed in every `npm test`.
import { describe, expect, it } from "vitest";
import type { CaptureProposalView } from "../../apps/web/src/features/capture/capture-client";
import { ASK_AGAIN_AFTER_MS, MOST_REPEATS, askUntilSettled } from "../../apps/web/src/features/capture/ai/useProposal";
import { usableSpans } from "../../apps/web/src/shared/theme-components/HighlightedText";

const view = (proposalState: CaptureProposalView["proposalState"]): CaptureProposalView =>
  ({ proposalState, values: [], notKnownNames: [], mayCreateCommitments: true });

/** Counts the asks and the waits, and keeps no real time. */
function planWith(replies: Array<CaptureProposalView | Error>, isCurrent: () => boolean = () => true) {
  const waits: number[] = [];
  let asks = 0;
  return {
    waits,
    asks: () => asks,
    plan: {
      ask: async () => {
        const reply = replies[Math.min(asks, replies.length - 1)];
        asks += 1;
        if (reply instanceof Error) throw reply;
        return reply;
      },
      wait: async (milliseconds: number) => { waits.push(milliseconds); },
      isCurrent,
    },
  };
}

describe("askUntilSettled (T-PRP polling, DEC-F020-03)", () => {
  it("asks once when the hub answers at once", async () => {
    const run = planWith([view("shown")]);
    expect((await askUntilSettled(run.plan))?.proposalState).toBe("shown");
    expect(run.asks()).toBe(1);
    expect(run.waits).toEqual([]);
  });

  it("asks again after 5 seconds while the hub says preparing, then takes the answer", async () => {
    const run = planWith([view("preparing"), view("preparing"), view("shown")]);
    expect((await askUntilSettled(run.plan))?.proposalState).toBe("shown");
    expect(run.asks()).toBe(3);
    expect(run.waits).toEqual([ASK_AGAIN_AFTER_MS, ASK_AGAIN_AFTER_MS]);
    expect(ASK_AGAIN_AFTER_MS).toBe(5_000);
  });

  it("stops after 6 repeats and says not available", async () => {
    const run = planWith([view("preparing")]);
    expect((await askUntilSettled(run.plan))?.proposalState).toBe("not_available");
    expect(MOST_REPEATS).toBe(6);
    expect(run.asks()).toBe(1 + MOST_REPEATS);
    expect(run.waits).toHaveLength(MOST_REPEATS);
  });

  it("reads a failed call as not available and does not ask again", async () => {
    const run = planWith([new Error("down")]);
    expect((await askUntilSettled(run.plan))?.proposalState).toBe("not_available");
    expect(run.asks()).toBe(1);
  });

  it("tells nothing once the screen has moved on", async () => {
    let current = true;
    const run = planWith([view("preparing")], () => current);
    const wait = run.plan.wait;
    run.plan.wait = async (milliseconds) => { await wait(milliseconds); current = false; };
    expect(await askUntilSettled(run.plan)).toBeUndefined();
    expect(run.asks()).toBe(1);
  });
});

describe("usableSpans (T-SRC-01: a span outside the text is ignored)", () => {
  const text = "Hello world, this is the body.";

  it("keeps spans that lie inside the text, in order", () => {
    expect(usableSpans(text, [{ start: 13, end: 17 }, { start: 0, end: 5 }])).toEqual([{ start: 0, end: 5 }, { start: 13, end: 17 }]);
  });

  it("drops a span past the end, a negative one, an empty one, a backwards one and one that is not whole", () => {
    const outside = [{ start: 500, end: 600 }, { start: -1, end: 4 }, { start: 3, end: 3 }, { start: 9, end: 3 }, { start: 0.5, end: 2 }, { start: 20, end: text.length + 1 }];
    expect(usableSpans(text, outside)).toEqual([]);
  });

  it("joins spans that overlap or touch, so no text is marked twice", () => {
    expect(usableSpans(text, [{ start: 0, end: 5 }, { start: 3, end: 8 }, { start: 8, end: 10 }])).toEqual([{ start: 0, end: 10 }]);
  });
});
