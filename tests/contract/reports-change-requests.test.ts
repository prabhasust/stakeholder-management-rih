// F-027 T004 (CR-F027-03; FR-014, NFR-SEC-L01, FS-ACC-08): the access-log entry's `detail` may hold the nine keys a
// report entry needs. The change is additive: a key outside the list is still refused.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SCHEMA_PATH = "packages/canonical-model/schemas/access-log-entry.schema.json";
const ORGANISATION_ID = "0e5a1000-0000-5000-8000-00000000a001";
const ROLE_ID = "0e5a1000-0000-5000-8000-00000000a002";
const TOPIC_ID = "0e5a1000-0000-5000-8000-00000000a003";
const OWNER_ID = "0e5a1000-0000-5000-8000-00000000a004";

const REPORT_DETAIL = [
  "door=backend-for-frontend", "requestId=req-f027-1", "view=executive", "format=xlsx", "leftOut=3",
  `filterRole=${ROLE_ID}`, `filterTopic=${TOPIC_ID}`, `filterOrganisation=${ORGANISATION_ID}`, `filterOwner=${OWNER_ID}`,
  "filterFrom=2026-01-01", "filterTo=2026-12-01",
].join(";");

function entryWithDetail(detail: string): Record<string, unknown> {
  return { id: ORGANISATION_ID, actingUser: OWNER_ID, requestId: "req-f027-1", action: "read", outcome: "allowed", detail };
}

function validateEntry(entry: Record<string, unknown>): boolean {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object)(entry) as boolean;
}

describe("CR-F027-03 the access-log entry detail keys (T-LOG-01 part)", () => {
  it("fr_014 an entry whose detail holds the nine report keys, with uuid and date values, is valid", () => {
    expect(validateEntry(entryWithDetail(REPORT_DETAIL))).toBe(true);
  });

  it("fr_014 a key outside the list is still refused", () => {
    expect(validateEntry(entryWithDetail(`${REPORT_DETAIL};title=Board-paper`))).toBe(false);
  });

  it("fr_014 a key that is not one of the keys of F-006 or of this change is refused", () => {
    expect(validateEntry(entryWithDetail("filterName=Acme"))).toBe(false);
  });
});
