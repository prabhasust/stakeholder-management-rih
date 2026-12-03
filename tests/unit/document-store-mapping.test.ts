// T-MAP-01: the one mapping file between Graph names and hub names (FR-013, SIM-CON-07, data-model §9).
// Each field round-trips hub -> Graph -> hub with no loss, and a Graph field the mapping does not name is not passed on.
import { describe, expect, it } from "vitest";
import { fromGraphItem, graphNameOf, toGraphItem, type HubItemFields } from "../../connectors/document-store/mapping";

const hubFields: HubItemFields = {
  ref: { driveId: "drive-network", itemId: "sim-DOC-TEST-001" },
  hubDocumentId: "0b5b1d0e-3a52-4a8e-9c3e-6a1b2f0c7d11",
  title: "Depot charging briefing",
  extension: ".txt",
  webUrl: "https://simulated.invalid/sites/srih-hub/drive-network/sensitive/doc",
  documentDate: "2026-11-30",
  folderItemId: "folder-network-sensitive",
  folderPath: "/sensitive",
  size: 1234,
  quickXorHash: "c2ltdWxhdGVkLWhhc2g=",
};

describe("T-MAP-01 one mapping between Graph and the hub", () => {
  it("round-trips every field of data-model §9 with no loss", () => {
    expect(fromGraphItem(toGraphItem(hubFields))).toEqual(hubFields);
  });

  it("puts each hub field under the Graph name data-model §9 gives it", () => {
    const graph = toGraphItem(hubFields);
    expect(graph.id).toBe(hubFields.ref.itemId);
    expect(graph.parentReference).toEqual({ driveId: "drive-network", id: "folder-network-sensitive", path: "/sensitive" });
    expect(graph.name).toBe(`${hubFields.hubDocumentId}--Depot charging briefing.txt`);
    expect(graph.webUrl).toBe(hubFields.webUrl);
    expect(graph.fileSystemInfo?.createdDateTime?.slice(0, 10)).toBe("2026-11-30");
    expect(graph.size).toBe(1234);
    expect(graph.file?.hashes?.quickXorHash).toBe(hubFields.quickXorHash);
  });

  it("does not pass on a Graph field the mapping does not name", () => {
    const fromVendor = {
      ...toGraphItem(hubFields),
      lastModifiedDateTime: "2026-12-01T00:00:00Z",
      createdBy: { user: { id: "someone" } },
    };
    const mapped = fromGraphItem(fromVendor) as unknown as Record<string, unknown>;
    expect(Object.keys(mapped).sort()).toEqual(Object.keys(hubFields).sort());
    expect(JSON.stringify(mapped)).not.toContain("someone");
    expect(JSON.stringify(mapped)).not.toContain("2026-12-01");
  });

  it("names a stored file {hubDocumentId}--{fileName}, so a repeat can find it", () => {
    expect(graphNameOf(hubFields.hubDocumentId, "notes.txt")).toBe(`${hubFields.hubDocumentId}--notes.txt`);
  });
});
