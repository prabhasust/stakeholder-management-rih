// pr feedback 1, item 1 (FR-007, FR-016, NFR-SEC-L03; data-model §5.2): an AI query entry names a document source by
// a uuid version 5 that anyone can recompute from the document's location, so F-006's uuid-only `recordIds` (AM-15)
// keeps it instead of writing `invalid:<length>`. Synthetic data only.
import { describe, expect, it } from "vitest";
import { documentLogIdOf, SRIH_DOCUMENT_NAMESPACE, uuidVersion5 } from "../../services/bff/src/assistant/document-log-id";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** RFC 4122 Appendix C's DNS namespace, the namespace of the public test vector below. */
const DNS_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

describe("document log id (data-model §5.2)", () => {
  it("matches the public uuid v5 test vector for the DNS namespace and the name python.org", () => {
    expect(uuidVersion5(DNS_NAMESPACE, "python.org")).toBe("886313e1-3b8a-5372-9b90-0c9aee199e5d");
  });

  it("names a seeded document by the uuid an auditor recomputes from <driveId>:<itemId>", () => {
    expect(SRIH_DOCUMENT_NAMESPACE).toBe("3f6b2c1e-8d4a-4e7b-9c25-71a0d5e4b9f3");
    expect(documentLogIdOf("drive-network", "sim-SRC-073")).toBe("abe91d02-6c44-5e03-996b-4bb7f6ab3574");
  });

  it("gives a lower-case uuid with version 5 and the RFC 4122 variant, the same every time", () => {
    const id = documentLogIdOf("drive-retail-facing", "sim-DOCF-003");
    expect(id).toMatch(UUID);
    expect(id[14]).toBe("5");
    expect(["8", "9", "a", "b"]).toContain(id[19]);
    expect(documentLogIdOf("drive-retail-facing", "sim-DOCF-003")).toBe(id);
  });

  it("gives two different documents two different ids", () => {
    expect(documentLogIdOf("drive-network", "sim-SRC-073")).not.toBe(documentLogIdOf("drive-network", "sim-SRC-042"));
  });
});
