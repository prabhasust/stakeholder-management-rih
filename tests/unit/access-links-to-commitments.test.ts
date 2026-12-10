// F-021 CR-F021-12 (T111; FR-006, NFR-001): a link read for commitment ids skips the `srih_interactions(<id>)` read, and only
// when the caller says so. Every other link read still reads the artefact, and a link to another user's draft interaction is
// still dropped there. Written to show both halves: the skip saves the reads, and the default keeps the draft rule.
import { describe, expect, it } from "vitest";
import { checkSettings } from "../../packages/access-model";
import { listRecords } from "../../services/bff/src/access/access-reads";
import { createAccessRequest, type AccessControlledRecordsDependencies } from "../../services/bff/src/access/access-request";
import { GROUP, validSettingRows } from "../support/access-settings-fixtures";

const ME = "00000000-0000-4000-8000-000000000001";
const COLLEAGUE = "00000000-0000-4000-8000-000000000002";
const DRAFT_OF_COLLEAGUE = "00000000-0000-4000-8000-0000000000aa";
const COMMITMENT = "00000000-0000-4000-8000-0000000000bb";

const link = (id: string, artefact: string) => ({ id, version: "1", person: ME, artefact, role: ME, scope: "network", sensitivity: "general" });
const success = (operation: string, value: unknown) => ({ status: "success", operation, value, durationMilliseconds: 0, retryCount: 0 });

/** A store holding two links, one to a colleague's draft interaction and one to a commitment; it counts the interaction reads. */
function requestOverTwoLinks() {
  const interactionReads: string[] = [];
  const store = {
    listRecords: async () => success("listRecords", { records: [link("link-draft", DRAFT_OF_COLLEAGUE), link("link-commitment", COMMITMENT)] }),
    readRecord: async (table: string, id: string) => {
      interactionReads.push(`${table}:${id}`);
      // The draft is there; a commitment id is no interaction.
      if (id === DRAFT_OF_COLLEAGUE) return success("readRecord", { id, status: "draft", responsiblePerson: COLLEAGUE });
      return { status: "failure", operation: "readRecord", error: { category: "not_found", retryable: false }, durationMilliseconds: 0, retryCount: 0 };
    },
  };
  const dependencies = {
    gateway: { forUser: () => store },
    settingsReader: { read: async () => checkSettings(validSettingRows()) },
    diagnostics: { record: () => undefined },
    accessLog: { write: async () => ({ written: true }) },
    sendEvents: async () => undefined,
  } as unknown as AccessControlledRecordsDependencies;
  const tokenGroups = [GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral];
  const request = createAccessRequest(dependencies, { objectId: ME, tokenGroups, requestId: "links-to-commitments", signedInUser: { reference: ME, token: "test-only-unused" } });
  return { request, interactionReads };
}

const idsOf = (read: Awaited<ReturnType<typeof listRecords>>) => (read.status === "success" ? read.value.records.map((row) => row.id) : read);

describe("CR-F021-12 reading links for commitment ids", () => {
  it("fr_006 by default each link's artefact is read, and a link to a colleague's draft is dropped", async () => {
    const { request, interactionReads } = requestOverTwoLinks();
    const read = await listRecords(request, "link", { fields: ["person", "artefact"] });
    expect(idsOf(read)).toEqual(["link-commitment"]);
    expect(interactionReads.sort()).toEqual([`interaction:${COMMITMENT}`, `interaction:${DRAFT_OF_COLLEAGUE}`].sort());
  });

  it("nfr_001 told the artefacts are commitment ids, no interaction is read for any link", async () => {
    const { request, interactionReads } = requestOverTwoLinks();
    const read = await listRecords(request, "link", { fields: ["person", "artefact"] }, { artefactsAreCommitmentIds: true });
    // Both rows come back: the caller uses only the ids, to read commitments as the user. That is the trade the CR states.
    expect(idsOf(read)).toEqual(["link-draft", "link-commitment"]);
    expect(interactionReads).toEqual([]);
  });
});
