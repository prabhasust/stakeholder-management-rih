// @vitest-environment jsdom
// T016 (TS-27 timeline part; FR-006, FR-028, NFR-UX-09, NFR-UX-10): the timeline's messages are UI-07's words (M-01 to
// M-04), dates read "27 Nov 2026", times are Canberra time with daylight saving, and the word "scope" is in no message and
// no rendered state. The block (shared) and the interaction feature's messages (UI-07) must say the same thing.
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CONFIRM_RULE_WORDS, TIMELINE_MESSAGES, timelineProblemMessage } from "../../apps/web/src/features/interactions/interaction-messages";
import { CONFIRM_RULE_SENTENCES } from "../../services/bff/src/interactions/confirm-rules";
import { formatDate, formatTime } from "../../apps/web/src/shared/format/date-time";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";
import { Timeline } from "../../apps/web/src/shared/timeline/Timeline";
import type { TimelineClient, TimelinePageView } from "../../apps/web/src/shared/timeline/timeline-client";

afterEach(cleanup);

const SUBJECT = { recordType: "person", recordId: "00000000-0000-4000-8000-0000000000a1" } as const;
const page = (rollUpComplete = true): TimelinePageView => ({ entries: [], pageSize: 25, rollUpComplete });

describe("UI-07 timeline messages (M-01 to M-04)", () => {
  it("fr_028 are the words of the screen contract", () => {
    expect(TIMELINE_MESSAGES.loading).toBe("Loading the history…"); // M-01
    expect(TIMELINE_MESSAGES.busy).toBe("The hub is busy right now and can't show this history. Try again in a minute."); // M-02
    expect(TIMELINE_MESSAGES.empty).toBe("No interactions yet."); // M-03
    expect(TIMELINE_MESSAGES.emptyAction).toBe("Log one"); // M-03
    expect(TIMELINE_MESSAGES.rollUpIncomplete).toBe("This history covers the first 300 people in this organisation and its units."); // M-04
  });

  it.each(["throttled", "unavailable", "no_answer"] as const)("fr_006 a %s reply is M-02", (kind) => {
    expect(timelineProblemMessage(new RecordsProblem(kind))).toBe(TIMELINE_MESSAGES.busy);
  });

  it("fr_006 every other problem kind gets a plain message that is not M-02 and holds no code or number", () => {
    for (const kind of ["not_allowed", "not_found", "bad_request", "log_unavailable", "identity_unavailable", "not_signed_in"] as const) {
      const message = timelineProblemMessage(new RecordsProblem(kind));
      expect(message.length, kind).toBeGreaterThan(0);
      expect(message, kind).not.toMatch(/\b\d{3}\b|urn:|srih_|undefined|Error/);
    }
    expect(timelineProblemMessage(new Error("a network failure"))).toBe(TIMELINE_MESSAGES.busy);
  });

  it("fr_028 the word 'scope' is in no message", () => {
    for (const message of Object.values(TIMELINE_MESSAGES)) expect(message).not.toMatch(/scope/i);
    for (const kind of ["not_allowed", "not_found", "bad_request", "log_unavailable", "throttled", "unavailable", "no_answer"] as const) {
      expect(timelineProblemMessage(new RecordsProblem(kind)), kind).not.toMatch(/scope/i);
    }
  });
});

describe("the block shows these words in each state (FR-006)", () => {
  it("fr_006 loading, empty, roll-up and busy are shown as UI-07 says, and 'scope' is not on the page", async () => {
    let release: (value: TimelinePageView) => void = () => {};
    const loading: TimelineClient = { getTimeline: () => new Promise((resolve) => { release = resolve; }) };
    const view = render(<Timeline client={loading} subject={SUBJECT} />);
    expect(screen.getByRole("status").textContent).toBe(TIMELINE_MESSAGES.loading);
    release(page(false));
    await screen.findByText(TIMELINE_MESSAGES.empty);
    expect(screen.getByText(TIMELINE_MESSAGES.rollUpIncomplete)).toBeTruthy();
    expect(view.container.textContent).not.toMatch(/scope/i);
    cleanup();

    const busy: TimelineClient = { getTimeline: async () => { throw new RecordsProblem("throttled"); } };
    const failed = render(<Timeline client={busy} subject={SUBJECT} />);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain(TIMELINE_MESSAGES.busy));
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(failed.container.textContent).not.toMatch(/scope/i);
  });
});

describe("the confirm rule sentences (UI-07 M-05 to M-07, T053)", () => {
  it("fr_021 the screen knows exactly the sentences the backend sends", () => {
    expect(CONFIRM_RULE_WORDS).toEqual(Object.values(CONFIRM_RULE_SENTENCES));
  });
});

describe("dates and times (FS 9.6)", () => {
  it("fr_028 a date reads '27 Nov 2026'", () => {
    expect(formatDate("2026-11-27T02:00:00Z")).toBe("27 Nov 2026");
  });

  it("fr_028 a time is Canberra time: daylight saving in November, standard time in July", () => {
    expect(formatDate("2026-11-27T22:00:00Z")).toBe("28 Nov 2026"); // 9:00 am on the next day in Canberra
    expect(formatTime("2026-11-27T22:00:00Z")).toBe("9:00 am");
    expect(formatTime("2026-07-01T00:00:00Z")).toBe("10:00 am");
  });
});
