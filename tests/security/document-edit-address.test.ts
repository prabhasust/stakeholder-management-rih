// F-024 T083 (TS-20 security part; FR-016, NFR-SEC-A11, FS-DOC-03): the rule that decides a document's edit address.
// The address is the file's own stored address, given unchanged, and only when all of these hold:
// - the user may update the document (F-006 `edit`) and it is not removed;
// - its file type is one the settings mark `editInMicrosoft365` (docx, xlsx, pptx);
// - the stored address is https, on the configured tenant's SharePoint host, and meets the contract's pattern.
// Otherwise it is null, with no fallback. A stored address that is http, `javascript:`, on another host or not an
// address at all gives null (the pack's DOC-EDIT-BAD-URL cases). With no tenant host configured, as in simulated mode,
// every document gives null (coordinator decision of 10 Dec; the real link is a person's sandbox check, T099).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { editAddressOf, type EditAddressFacts } from "../../services/bff/src/documents/edit-address";
import { DOCUMENT_CONTRACT } from "../support/document-doors";

/** A made-up tenant host for this test only; a real one is a setting a person enters for sandbox and live. */
const TENANT_HOST = "synthetic-tenant.sharepoint.com";
const GOOD_ADDRESS = `https://${TENANT_HOST}/sites/srih-simulated-site/Network%20General/Letter.docx`;

const contract = parse(readFileSync(DOCUMENT_CONTRACT, "utf8")) as { components: { schemas: { DocumentPageView: { properties: { editAddress: { pattern: string } } } } } };
const CONTRACT_PATTERN = new RegExp(contract.components.schemas.DocumentPageView.properties.editAddress.pattern);

const good: EditAddressFacts = { storedAddress: GOOD_ADDRESS, editableFileType: true, mayEdit: true, removed: false };

describe("fr_016 the edit address of a document", () => {
  it("is the stored address, unchanged, for a user who may edit an editable file on the tenant's host", () => {
    const address = editAddressOf(good, TENANT_HOST);
    expect(address).toBe(GOOD_ADDRESS);
    expect(address).toMatch(CONTRACT_PATTERN);
    expect(new URL(String(address)).protocol).toBe("https:");
  });

  it("is null for a user who may not edit (an Executive or an Approver) and for a removed document", () => {
    expect(editAddressOf({ ...good, mayEdit: false }, TENANT_HOST)).toBeNull();
    expect(editAddressOf({ ...good, removed: true }, TENANT_HOST)).toBeNull();
  });

  it("is null for a file type not marked for Microsoft 365 editing (pdf, txt)", () => {
    expect(editAddressOf({ ...good, editableFileType: false }, TENANT_HOST)).toBeNull();
  });

  it.each([
    ["http", `http://${TENANT_HOST}/sites/srih-simulated-site/Letter.docx`],
    ["javascript", "javascript:alert(1)"],
    ["another host", "https://elsewhere.invalid/sites/srih-simulated-site/Letter.docx"],
    ["a SharePoint host that is not the tenant's", "https://another-tenant.sharepoint.com/sites/x/Letter.docx"],
    ["not an address", "not a url"],
    ["empty", ""],
    ["a quote in the address", `https://${TENANT_HOST}/sites/x/Le"tter.docx`],
  ])("is null for a stored address that is %s", (_name, storedAddress) => {
    expect(editAddressOf({ ...good, storedAddress }, TENANT_HOST)).toBeNull();
  });

  it("is null for every document when no tenant host is configured (simulated mode)", () => {
    expect(editAddressOf(good, undefined)).toBeNull();
    expect(editAddressOf({ ...good, storedAddress: "https://simulated.invalid/sites/srih-simulated-site/Letter.docx" }, "simulated.invalid")).toBeNull();
  });
});
