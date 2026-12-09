// T010 (a) (F-028 US3; FR-015, CR-F028-02, A-04): the reply reader and the declined event. Precedence is
// `srih.writeRefused` > `srih.declined` > message > no message. A decline carries no text on to the hub, and the event
// twice is one decline (T-DECL-02). Synthetic data only.
import { describe, expect, it } from "vitest";
import { loadVendorContract } from "../../connectors/assistant/mapping";
import { DECLINED_EVENT, parseActivityStream, readReply } from "../../connectors/assistant/reply-reader";

const contract = loadVendorContract().contract;

const DECLINED = { id: "d1", type: "event", name: "srih.declined" };
const WRITE_REFUSED = { id: "w1", type: "event", name: "srih.writeRefused" };
const MESSAGE = { id: "m1", type: "message", text: "Synthetic text the hub must never show beside a decline." };

function read(activities: Array<Record<string, unknown>>) {
  const body = `${activities.map((activity) => `event: activity\ndata: ${JSON.stringify(activity)}\n\n`).join("")}event: end\n\n`;
  const parsed = parseActivityStream(body, contract);
  if (parsed.kind !== "activities") throw new Error("The test stream did not parse.");
  return readReply(parsed.activities, () => ({ kind: "unknown" }));
}

describe("T-DECL-02 the reply reader and srih.declined", () => {
  it("names the event the way the contract does", () => {
    expect(DECLINED_EVENT).toBe("srih.declined");
  });

  it("the declined event alone is a declined reply", () => {
    expect(read([DECLINED]).reply).toEqual({ kind: "declined" });
  });

  it("the declined event with a message is a declined reply, and the message text is dropped", () => {
    const reading = read([MESSAGE, DECLINED]);
    expect(reading.reply).toEqual({ kind: "declined" });
    expect(JSON.stringify(reading.reply)).not.toContain("Synthetic text");
  });

  it("the write refusal wins over the declined event, whichever comes first", () => {
    expect(read([WRITE_REFUSED, DECLINED]).reply).toEqual({ kind: "write_refused" });
    expect(read([DECLINED, WRITE_REFUSED]).reply).toEqual({ kind: "write_refused" });
  });

  it("the declined event twice is one declined reply and is not counted as dropped", () => {
    const reading = read([DECLINED, { ...DECLINED }]);
    expect(reading.reply).toEqual({ kind: "declined" });
    expect(reading.droppedActivityCount).toBe(0);
  });

  it("a different event is still only dropped and counted", () => {
    const reading = read([{ id: "e1", type: "event", name: "synthetic.otherEvent" }]);
    expect(reading.reply).toEqual({ kind: "no_message" });
    expect(reading.droppedActivityCount).toBe(1);
  });
});
