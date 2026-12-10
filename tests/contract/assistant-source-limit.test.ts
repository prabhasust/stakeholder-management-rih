// Ask's source limit (CR-F016-10, pr feedback 4 B2): 167 distinct sources pass, 168 are refused. The limit is one
// setting (CITATION_MAX_COUNT), enforced in one place (the reply reader): an answer over it is refused whole as bad
// data, never trimmed. The contracts that describe the same lists must say the same number.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadVendorContract } from "../../connectors/assistant/mapping";
import { CITATION_MAX_COUNT } from "../../connectors/assistant/port";
import { readReply, type Activity } from "../../connectors/assistant/reply-reader";

const contract = loadVendorContract().contract;
const CONTRACTS = "specs/019-assistant-connector-and-ai/contracts";

/** A message citing `count` different sources, each made up for this test. */
const messageCiting = (count: number, id = "m1"): Activity => ({
  id, type: "message", text: "The answer text.",
  entities: Array.from({ length: count }, (_, index) => ({ "@type": "Claim", appearance: { url: `https://example.invalid/${id}/${index}` } })),
});
const read = (activities: Activity[]) => readReply(activities, (url) => ({ kind: "record", record: { table: "interaction", id: url } })).reply;

describe("CR-F016-10 the source limit", () => {
  it("is 167: the six-week answer's 157 sources and a margin of 10", () => {
    expect(CITATION_MAX_COUNT).toBe(167);
  });

  it("passes on an answer with 167 sources and refuses one with 168, in one message", () => {
    expect(contract.validate("Activity", messageCiting(167))).toEqual([]);
    const reply = read([messageCiting(167)]);
    expect(reply?.kind === "message" ? reply.citations.length : 0).toBe(167);
    expect(read([messageCiting(168)])).toBeUndefined();
    expect(contract.validate("Activity", messageCiting(168))).not.toEqual([]);
  });

  it("counts the sources of all messages together, so splitting an answer does not get round it", () => {
    expect(read([messageCiting(100, "a"), messageCiting(68, "b")])).toBeUndefined();
  });

  it("is the same number in the backend's reply contract and the assistant seed contract", () => {
    const bff = parse(readFileSync(`${CONTRACTS}/assistant-bff.openapi.yaml`, "utf8")) as {
      components: { schemas: Record<string, { properties?: { sources?: { maxItems?: number } } }> };
    };
    const sourceLists = Object.values(bff.components.schemas).flatMap((schema) => schema.properties?.sources?.maxItems ?? []);
    expect(sourceLists).toEqual([CITATION_MAX_COUNT]);
    const seed = JSON.parse(readFileSync(`${CONTRACTS}/assistant-seed.schema.json`, "utf8")) as {
      $defs: { question: { properties: { sourceReferences: { maxItems: number } } } };
    };
    expect(seed.$defs.question.properties.sourceReferences.maxItems).toBe(CITATION_MAX_COUNT);
  });
});
