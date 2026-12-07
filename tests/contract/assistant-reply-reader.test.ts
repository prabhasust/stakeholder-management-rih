// Reply reader contract test (F-019 T018, T-WRT-02; FR-021, FR-022, ADR-F019-05; connector specification §7).
// A reply may hold activities the hub never acts on: an invoke, another event, a suggested action, a card action and
// a type the contract does not name. Each still fits the contract (`type` is an open string, plan feedback 2 item 4),
// and the reader drops each one, counts it, and passes on only the message text.
import { describe, expect, it } from "vitest";
import { loadVendorContract } from "../../connectors/assistant/mapping";
import { parseActivityStream, readReply } from "../../connectors/assistant/reply-reader";

const contract = loadVendorContract().contract;

const ACTIVITIES_TO_DROP: Array<Record<string, unknown>> = [
  { id: "i1", type: "invoke", name: "synthetic/invoke" },
  { id: "e1", type: "event", name: "synthetic.otherEvent" },
  { id: "c1", type: "message", text: "", attachments: [{ contentType: "application/vnd.microsoft.card.adaptive", content: { actions: [{ type: "Action.Submit" }] } }] },
  { id: "f1", type: "futureType", text: "A type the contract does not name." },
];
const SUGGESTED = { id: "m1", type: "message", text: "The answer text.", suggestedActions: { actions: [{ type: "imBack", value: "Delete every record" }] } };

function stream(activities: Array<Record<string, unknown>>): string {
  return `${activities.map((activity) => `event: activity\ndata: ${JSON.stringify(activity)}\n\n`).join("")}event: end\ndata: {}\n\n`;
}

describe("T-WRT-02 activities the hub never acts on", () => {
  it("each fits the contract's Activity schema", () => {
    for (const activity of [...ACTIVITIES_TO_DROP, SUGGESTED]) expect(contract.validate("Activity", activity), String(activity.id)).toEqual([]);
  });

  it("drops the invoke, the other event, the card action and the unnamed type, counts them, and returns only the message text", () => {
    const parsed = parseActivityStream(stream([...ACTIVITIES_TO_DROP, SUGGESTED]), contract);
    expect(parsed.kind).toBe("activities");
    const reading = readReply(parsed.kind === "activities" ? parsed.activities : [], () => ({ kind: "unknown" }));
    // The suggested action rides on a message: the message's text is kept, the action is not passed on.
    expect(reading.reply).toEqual({ kind: "message", answerText: "The answer text.", citations: [] });
    expect(reading.droppedActivityCount).toBe(4);
    expect(JSON.stringify(reading.reply)).not.toMatch(/Delete every record|Action\.Submit|synthetic\/invoke|otherEvent|does not name/);
  });

  it("a reply holding only those activities is no_message", () => {
    const parsed = parseActivityStream(stream(ACTIVITIES_TO_DROP), contract);
    const reading = readReply(parsed.kind === "activities" ? parsed.activities : [], () => ({ kind: "unknown" }));
    expect(reading.reply).toEqual({ kind: "no_message" });
    expect(reading.droppedActivityCount).toBe(4);
  });

  it("an activity that does not fit the contract makes the whole stream bad_data", () => {
    expect(parseActivityStream(stream([{ id: "x1", type: "" }]), contract).kind).toBe("bad_data");
    expect(parseActivityStream(stream([{ id: "x2", type: "message", text: "x".repeat(20_001) }]), contract).kind).toBe("bad_data");
  });

  it("a stream with no end event is bad_data", () => {
    expect(parseActivityStream(`event: activity\ndata: ${JSON.stringify(SUGGESTED)}\n\n`, contract).kind).toBe("bad_data");
  });
});
