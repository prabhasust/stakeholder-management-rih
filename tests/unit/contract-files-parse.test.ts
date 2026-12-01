// T001: the contract check, offline form. Each F-012 contract file must parse.
// Spectral is not run here: it would need a download, and nothing is downloaded (implementation-notes.md).
import { describe, expect, it } from "vitest";
import { loadContractFile } from "../support/contract-shape";

const contractDirectory = "specs/012-background-service-and-scheduled/contracts";
const contractFiles = [
  "job-control.openapi.yaml",
  "power-automate-flows.openapi.yaml",
  "job-events.schema.json",
  "flows-seed.schema.json",
];

describe("F-012 contract files", () => {
  for (const fileName of contractFiles) {
    it(`${fileName} parses`, () => {
      const parsed = loadContractFile(`${contractDirectory}/${fileName}`);
      expect(parsed).toBeTypeOf("object");
    });
  }
});
