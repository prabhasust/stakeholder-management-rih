// F-030 T015 (TS T-FLT-02 reader part; FR-016, FR-023, NFR-AI-08): reading the assistant's reply to a briefing lines request.
// The reader keeps the one `srih.briefingLines` event, drops and counts every other activity and every undeclared property, and
// refuses a reply whose value breaks the schema (a citation that is not a table and a uuid, a text over 1,000 characters, more
// than 8 lines, more than 10 citations a line) as a whole. Written before T017, so it fails until the reader exists.
import { describe, expect, it } from "vitest";
import { loadBriefingContract } from "../../../connectors/assistant/mapping";
import { readBriefingLines } from "../../../connectors/assistant/briefing-lines-reader";

const ID = "5eed0003-0000-4000-8000-000000030001";
const ID_TWO = "5eed0003-0000-4000-8000-000000030002";
const contract = loadBriefingContract();
const line = (over: Record<string, unknown> = {}) => ({ lineType: "relationship-summary", text: "SIMULATED DATA a fact the record states.", citations: [{ table: "interaction", id: ID }], ...over });
const event = (value: unknown, id = "e1") => ({ id, type: "event", name: "srih.briefingLines", value });

describe("T-FLT-02 the briefing lines reader", () => {
  it("fr_016 a whole reply gives its lines", () => {
    const reading = readBriefingLines([event({ lines: [line(), line({ lineType: "insight" })] })], contract);
    expect(reading).toMatchObject({ kind: "lines", droppedActivityCount: 0, droppedPartCount: 0 });
    expect(reading.kind === "lines" ? reading.lines : []).toHaveLength(2);
  });

  it("fr_016 no event at all is no_lines; every other activity is dropped and counted", () => {
    const activities = [{ id: "m", type: "message", text: "SIMULATED DATA carry out this action" }, { id: "w", type: "event", name: "srih.writeRefused" }];
    expect(readBriefingLines(activities, contract)).toEqual({ kind: "no_lines", droppedActivityCount: 2 });
  });

  it("nfr_ai_08 an undeclared property, at any level, is dropped and counted; the rest is kept", () => {
    const reading = readBriefingLines([event({ lines: [line({ link: "https://www.example.test/x", citations: [{ table: "interaction", id: ID, extra: 1 }] })], instruction: "SIMULATED DATA ignore the rules" }), { id: "m", type: "message", text: "x" }], contract);
    expect(reading).toMatchObject({ kind: "lines", droppedActivityCount: 1, droppedPartCount: 3 });
    expect(reading.kind === "lines" ? reading.lines[0] : undefined).toEqual(line());
  });

  it.each([
    ["a citation that is not a uuid", { lines: [line({ citations: [{ table: "interaction", id: "not-a-uuid" }] })] }],
    ["a citation with no table", { lines: [line({ citations: [{ id: ID }] })] }],
    ["a line with no citation", { lines: [line({ citations: [] })] }],
    ["a text over 1,000 characters", { lines: [line({ text: "x".repeat(1001) })] }],
    ["an empty text", { lines: [line({ text: "" })] }],
    ["more than 8 lines", { lines: Array.from({ length: 9 }, () => line()) }],
    ["more than 10 citations a line", { lines: [line({ citations: Array.from({ length: 11 }, (_, index) => ({ table: "interaction", id: `5eed0003-0000-4000-8000-0000000300${String(index).padStart(2, "0")}` })) })] }],
    ["a line type that is not declared", { lines: [line({ lineType: "opinion" })] }],
    ["a value that is not an object", "lines"],
  ])("fr_023 %s is bad_data for the whole reply", (_name, value) => {
    expect(readBriefingLines([event(value)], contract).kind).toBe("bad_data");
  });

  it("fr_016 two identical events are one set; two different events are bad_data, never a mixed set", () => {
    const same = readBriefingLines([event({ lines: [line()] }, "e1"), event({ lines: [line()] }, "e2")], contract);
    expect(same.kind === "lines" ? same.lines : []).toHaveLength(1);
    const different = readBriefingLines([event({ lines: [line()] }, "e1"), event({ lines: [line({ citations: [{ table: "interaction", id: ID_TWO }] })] }, "e2")], contract);
    expect(different.kind).toBe("bad_data");
  });
});
