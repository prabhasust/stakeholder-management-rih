// @vitest-environment jsdom
// F-025 T043 and T046 (FR-001, FR-005, FR-022, BRU-14, NFR-UX-10; TS-21 form part): the assessment dialog. M-01 is at the top;
// status and sentiment are choices with icon and word; the four scores are 1 to 5; the comment counts out of 4,000; a field
// still to choose shows its M-03 words and sends nothing; a refusal shows M-02; throttled, down and unknown outcomes show
// F-013's words; every entry is kept; one Idempotency-Key is reused for the same change. The browser run is
// tests/e2e/relationship-form.spec.ts.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AssessmentForm, COMMENT_LIMIT } from "../../apps/web/src/features/relationships/AssessmentForm";
import { RelationshipSessionProvider } from "../../apps/web/src/features/relationships/relationship-session-provider";
import type { StakeholderAssessmentsView } from "../../apps/web/src/features/relationships/relationship-client";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";

afterEach(cleanup);

const ID = "11111111-1111-4111-8111-111111111111";
const saved: StakeholderAssessmentsView = {
  stakeholder: { kind: "person", id: ID, name: "Test Person", sensitivity: "general" }, assessmentAccess: true, relationshipStatus: "cooling",
  latest: null, history: [], trend: [], historyComplete: true, canRecord: true, maskedFields: [],
};
const problem = (kind: string, status: number, field?: string) =>
  new Response(JSON.stringify({ type: `urn:srih:problem:${kind}`, title: "x", status, requestId: ID, ...(field ? { field } : {}) }), { status, headers: { "Content-Type": "application/problem+json" } });
const ok = () => new Response(JSON.stringify(saved), { status: 200, headers: { "Content-Type": "application/json" } });

interface Sent { path: string; key: string | null; body: Record<string, unknown> }
let sent: Sent[];
let replies: Array<() => Response>;
const onSaved = vi.fn();
const onClose = vi.fn();

beforeEach(() => {
  sent = [];
  replies = [ok];
  onSaved.mockReset();
  onClose.mockReset();
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) { this.removeAttribute("open"); };
});

function show() {
  const fetchImpl = vi.fn(async (path: string, init: RequestInit) => {
    sent.push({ path, key: new Headers(init.headers).get("Idempotency-Key"), body: JSON.parse(String(init.body)) as Record<string, unknown> });
    return (replies.shift() ?? ok)();
  }) as unknown as typeof fetch;
  return render(
    <RelationshipSessionProvider signIn={{ getToken: async () => "token", fetchImpl }}>
      <AssessmentForm kind="people" id={ID} name="Test Person" onSaved={onSaved} onClose={onClose} />
    </RelationshipSessionProvider>,
  );
}

const choose = (group: string, label: string) => fireEvent.click(within(screen.getByTestId(`field-${group}`)).getByRole("radio", { name: label }));
function fillRequired() {
  choose("relationshipStatus", "Cooling");
  for (const field of ["power", "proximity", "interest", "urgency"]) choose(field, "3");
}
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save assessment" }));

describe("TS-21 what the form shows", () => {
  it("fr_005 puts the reminder M-01 first, before any field", () => {
    show();
    const form = screen.getByRole("dialog").querySelector("form")!;
    expect(form.firstElementChild?.textContent).toBe(RELATIONSHIP_WORDS.M01);
  });

  it("fr_001 offers four status choices with icon and word, three sentiments and Not recorded, and 1 to 5 for each score", () => {
    show();
    const statuses = within(screen.getByTestId("field-relationshipStatus"));
    expect(statuses.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual(["Strong", "Steady", "Cooling", "At risk"]);
    expect(screen.getByTestId("field-relationshipStatus").querySelectorAll("svg")).toHaveLength(4);
    const sentiments = within(screen.getByTestId("field-sentiment")).getAllByRole("radio");
    expect(sentiments.map((radio) => radio.closest("label")?.textContent)).toEqual(["Positive", "Neutral", "Negative", "Not recorded"]);
    // "Not recorded" is the starting choice: sentiment is optional.
    expect((sentiments[3] as HTMLInputElement).checked).toBe(true);
    for (const field of ["power", "proximity", "interest", "urgency"]) {
      expect(within(screen.getByTestId(`field-${field}`)).getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual(["1 (low)", "2", "3", "4", "5 (high)"]);
    }
  });

  it("fr_005 has no score, assessed-by or date to type", () => {
    show();
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).not.toMatch(/priority score|assessed by|assessed on|rating|scope/i);
    expect(dialog.querySelectorAll("input[type=text], input[type=date], input[type=number]")).toHaveLength(0);
  });

  it("fr_001 counts the comment out of 4,000", () => {
    show();
    expect(screen.getByTestId("comment-count").textContent).toBe("0 of 4,000");
    fireEvent.change(screen.getByRole("textbox", { name: "Comment" }), { target: { value: "Met twice." } });
    expect(screen.getByTestId("comment-count").textContent).toBe("10 of 4,000");
  });
});

describe("TS-21 what the form sends", () => {
  it("fr_001 sends the entries only, with one Idempotency-Key, and hands the saved view on", async () => {
    show();
    fillRequired();
    choose("sentiment", "Positive");
    fireEvent.change(screen.getByRole("textbox", { name: "Comment" }), { target: { value: "  Met twice.  " } });
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
    expect(sent).toHaveLength(1);
    expect(sent[0].path).toBe("/api/v1/relationships/people/" + ID + "/assessments");
    expect(sent[0].key).toMatch(/^[0-9a-f-]{36}$/);
    expect(sent[0].body).toEqual({ relationshipStatus: "cooling", sentiment: "positive", power: 3, proximity: 3, interest: 3, urgency: 3, comment: "Met twice." });
  });

  it("fr_001 sends sentiment and comment as null when they are left alone", async () => {
    show();
    fillRequired();
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(sent[0].body).toMatchObject({ sentiment: null, comment: null });
  });

  it("fr_022 shows M-03 for the first field still to choose, sends nothing and keeps every entry", () => {
    show();
    choose("relationshipStatus", "Steady");
    choose("power", "4");
    fireEvent.change(screen.getByRole("textbox", { name: "Comment" }), { target: { value: "Kept." } });
    save();
    const alert = screen.getByTestId("save-problem");
    expect(alert.textContent).toContain("Choose a number from 1 to 5 for proximity.");
    expect(alert.textContent).toContain("Nothing was saved; your entries are kept.");
    expect(sent).toHaveLength(0);
    expect((within(screen.getByTestId("field-relationshipStatus")).getByRole("radio", { name: "Steady" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("textbox", { name: "Comment" }) as HTMLTextAreaElement).value).toBe("Kept.");
  });

  it("fr_022 asks for a relationship status first, in M-03's words", () => {
    show();
    save();
    expect(screen.getByTestId("save-problem").textContent).toContain("Choose a relationship status.");
  });

  it("fr_022 says a comment over 4,000 characters is too long, and sends nothing", () => {
    show();
    fillRequired();
    fireEvent.change(screen.getByRole("textbox", { name: "Comment" }), { target: { value: "x".repeat(COMMENT_LIMIT + 1) } });
    save();
    expect(screen.getByTestId("save-problem").textContent).toContain("The comment can be at most 4,000 characters.");
    expect(sent).toHaveLength(0);
  });
});

describe("TS-21 refusals and failures keep every entry", () => {
  const entriesKept = () => {
    expect((within(screen.getByTestId("field-relationshipStatus")).getByRole("radio", { name: "Cooling" }) as HTMLInputElement).checked).toBe(true);
    expect((within(screen.getByTestId("field-power")).getByRole("radio", { name: "3" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("textbox", { name: "Comment" }) as HTMLTextAreaElement).value).toBe("Kept.");
  };
  async function saveWith(reply: () => Response) {
    replies = [reply];
    show();
    fillRequired();
    fireEvent.change(screen.getByRole("textbox", { name: "Comment" }), { target: { value: "Kept." } });
    save();
    await screen.findByTestId("save-problem");
  }

  it("fr_022 a server 400 naming a field shows that field's M-03 words and keeps the entries", async () => {
    await saveWith(() => problem("bad_request", 400, "power"));
    expect(screen.getByTestId("save-problem").textContent).toContain("Choose a number from 1 to 5 for power.");
    expect(screen.getByTestId("save-problem").textContent).toContain("Nothing was saved; your entries are kept.");
    entriesKept();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("fr_001 a refusal for a caller who does not own the stakeholder shows M-02", async () => {
    await saveWith(() => problem("not_allowed", 403));
    expect(screen.getByTestId("save-problem").textContent).toBe(RELATIONSHIP_WORDS.M02);
    entriesKept();
  });

  it("fr_022 an archived stakeholder shows M-14", async () => {
    await saveWith(() => problem("bad_request", 400, "stakeholder"));
    expect(screen.getByTestId("save-problem").textContent).toContain(RELATIONSHIP_WORDS.M14);
  });

  it.each([
    ["throttled", 429, "The hub is busy right now. Your change was not saved. Try again in a minute."],
    ["unavailable", 503, "The hub could not save this change. Nothing was changed. Try again."],
    ["outcome_unknown", 504, "The hub could not confirm the change."],
  ])("nfr_ux_10 %s shows F-013's words and keeps the entries", async (kind, status, words) => {
    await saveWith(() => problem(kind, status));
    expect(screen.getByTestId("save-problem").textContent).toContain(words);
    entriesKept();
  });

  it("nfr_ux_10 the hub not answering shows F-013's words and keeps the entries", async () => {
    replies = [() => { throw new Error("offline"); }];
    show();
    fillRequired();
    fireEvent.change(screen.getByRole("textbox", { name: "Comment" }), { target: { value: "Kept." } });
    save();
    await screen.findByTestId("save-problem");
    expect(screen.getByTestId("save-problem").textContent).toContain("The hub is not available right now.");
    entriesKept();
  });

  it("fr_001 saving the same change again reuses the Idempotency-Key; a changed entry gets a new one", async () => {
    replies = [() => problem("outcome_unknown", 504), () => problem("unavailable", 503), ok];
    show();
    fillRequired();
    save();
    await screen.findByTestId("save-problem");
    save();
    await waitFor(() => expect(sent).toHaveLength(2));
    await screen.findByTestId("save-problem");
    expect(sent[1].key).toBe(sent[0].key);
    choose("power", "5 (high)");
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(sent[2].key).not.toBe(sent[0].key);
  });

  it("fr_022 Cancel closes the dialog", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
  });
});
