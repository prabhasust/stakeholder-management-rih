// T-MAP-01: the one mail mapping file turns a Graph message and attachment into the hub's SavedMessage,
// AttachmentSummary and AttachmentContent, and drops everything else (FR-003, FR-015, US7-s8, SIM-CON-07,
// NFR-PRV-02, BRU-13; data-model §2 and §7).
import { describe, expect, it } from "vitest";
import { toAttachmentContent, toAttachmentSummary, toSavedMessage } from "../../connectors/outlook-mail/mapping";

const graphMessage = {
  id: "AAMkAD-SIM-0001",
  internetMessageId: "<SRC-024-U001@gov-sim.example>",
  conversationId: "AAQkAD-SIM-CONV-01",
  subject: "Network connection works schedule (SIMULATED DATA)",
  sentDateTime: "2026-11-20T23:10:00Z",
  receivedDateTime: "2026-11-20T23:10:05Z",
  from: { emailAddress: { name: "Invented Official", address: "official.001@gov-sim.example" } },
  toRecipients: [{ emailAddress: { name: "Invented Engager", address: "sim.engager01@evo-sim.example" } }],
  ccRecipients: [{ emailAddress: { name: "Invented Colleague", address: "sim.engager02@evo-sim.example" } }],
  body: { contentType: "html", content: "<p>Letter attached. SIMULATED DATA</p>" },
  attachments: [
    { "@odata.type": "#microsoft.graph.fileAttachment", id: "ATT-01", name: "letter.pdf", contentType: "application/pdf", size: 2048, isInline: false },
    { "@odata.type": "#microsoft.graph.itemAttachment", id: "ATT-02", name: "forwarded", contentType: null, size: 900, isInline: false },
    { "@odata.type": "#microsoft.graph.referenceAttachment", id: "ATT-03", name: "link", contentType: null, size: 0, isInline: false },
  ],
};

const SAVED_MESSAGE_FIELDS = ["attachments", "body", "conversationRef", "messageRef", "receivedAt", "recipients", "sender", "sentAt", "stableIdentity", "subject"];
const SUMMARY_FIELDS = ["attachmentRef", "contentStatus", "isInline", "kind", "mediaType", "name", "sizeBytes"];

describe("T-MAP-01 a Graph message maps to a SavedMessage", () => {
  it("maps every field of data-model §7 to its hub field", () => {
    const saved = toSavedMessage(graphMessage);
    expect(saved).toEqual({
      messageRef: "AAMkAD-SIM-0001",
      stableIdentity: "<SRC-024-U001@gov-sim.example>",
      conversationRef: "AAQkAD-SIM-CONV-01",
      subject: "Network connection works schedule (SIMULATED DATA)",
      sentAt: "2026-11-20T23:10:00Z",
      receivedAt: "2026-11-20T23:10:05Z",
      sender: { name: "Invented Official", workEmail: "official.001@gov-sim.example" },
      recipients: [
        { name: "Invented Engager", workEmail: "sim.engager01@evo-sim.example", kind: "to" },
        { name: "Invented Colleague", workEmail: "sim.engager02@evo-sim.example", kind: "cc" },
      ],
      body: { format: "html", content: "<p>Letter attached. SIMULATED DATA</p>" },
      attachments: [
        { attachmentRef: "ATT-01", name: "letter.pdf", kind: "file", mediaType: "application/pdf", sizeBytes: 2048, isInline: false, contentStatus: "available" },
        { attachmentRef: "ATT-02", name: "forwarded", kind: "attached_item", mediaType: null, sizeBytes: 900, isInline: false, contentStatus: "not_read" },
        { attachmentRef: "ATT-03", name: "link", kind: "link", mediaType: null, sizeBytes: 0, isInline: false, contentStatus: "not_read" },
      ],
    });
  });

  it("drops a Graph field the table does not list, so no Outlook data type leaves the connector", () => {
    const withExtras = { ...graphMessage, importance: "high", webLink: "https://example.invalid/x", "@odata.etag": "W/1" };
    const saved = toSavedMessage(withExtras);
    expect(Object.keys(saved).sort()).toEqual(SAVED_MESSAGE_FIELDS);
    expect(JSON.stringify(saved)).not.toMatch(/importance|webLink|odata/);
  });

  it("gives an empty name, not undefined, when Graph leaves a person's name out", () => {
    const saved = toSavedMessage({ ...graphMessage, from: { emailAddress: { address: "official.001@gov-sim.example" } } });
    expect(saved.sender).toEqual({ name: "", workEmail: "official.001@gov-sim.example" });
  });
});

describe("T-MAP-01 attachments", () => {
  it("returns only the AttachmentSummary fields for a listed attachment", () => {
    const withExtra = { ...graphMessage.attachments[0], extra: "dropped" };
    const summary = toAttachmentSummary(withExtra);
    expect(Object.keys(summary).sort()).toEqual(SUMMARY_FIELDS);
  });

  it("maps a fileAttachment's contentBytes to content, decoded, and nothing else", () => {
    const withContent = { ...graphMessage.attachments[0], contentBytes: Buffer.from("SIMULATED DATA").toString("base64"), lastModifiedDateTime: "x" };
    const content = toAttachmentContent(withContent);
    expect(Object.keys(content).sort()).toEqual([...SUMMARY_FIELDS, "content"].sort());
    expect(content.content.toString("utf8")).toBe("SIMULATED DATA");
    expect(content.kind).toBe("file");
  });
});
