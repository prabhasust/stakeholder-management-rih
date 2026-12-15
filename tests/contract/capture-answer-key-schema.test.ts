// T001 (TS-01; FR-034, FR-036): the capture answer-key schema compiles before the generator writes to it.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SCHEMA = "specs/018-capture/contracts/capture-answer-key.schema.json";

describe("capture-answer-key.schema.json", () => {
  it("compiles as a JSON Schema 2020-12 document", () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA, "utf8")) as object);
    expect(validate({})).toBe(false);
  });
});
