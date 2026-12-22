// F-024 T015 (TS-31; FR-027, FR-029, FR-030, NFR-003, NFR-SEC-D07, SYN-SAF-03, SIM-DAT-01, SIM-DAT-03, SIM-DAT-06 to
// SIM-DAT-09, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11, SYN-CHK-15, SYN-CHK-16, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10,
// SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SYN-PRN-07): the pack holds every case of data-model.md section 11, checked on the
// generated records, documents and labels seeds and on the generated upload files themselves. Written first: it fails
// until T017 to T020 write the plan, the key, the items and the wiring.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson, hashCanonicalJson } from "../../data/synthetic/canonical-json";
import { layoutDocuments, type LaidDocument } from "../../data/synthetic/document-layout";
import { loadPhraseBanks } from "../../data/synthetic/local-interactions";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../helpers/pack-version";
import { PUBLIC_SOURCE_KINDS } from "../helpers/public-sources-data";
import { isBriefingItem } from "../support/briefing-pack";
import { withoutF022Changes } from "../support/f022-earlier-rows";
import { withoutF033HiddenField } from "../support/f033-earlier-rows";
import { hubUsers, PATHS, readJsonIfThere, recordsOf, recordsSeed, rowsOf, type Row, type SeedRecord } from "../support/register-pack";

const GENERATED = "data/synthetic/generated";
const UPLOADS = `${GENERATED}/uploads`;
const FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";
const WATERMARK = "SIMULATED DATA";
const FOUR_MB = 4_194_304;

/** The base's pack items (2.16.0): their count and a digest of every item's own hash, in order (the "hash list" of TS-31). */
const EARLIER_ITEM_COUNT = 2071;
const EARLIER_ITEMS_DIGEST = "9922cd38e153aa29dce656ef5a4bef61a67b0591c26976886ad9fd2896d5a04d";
/**
 * F-027, merged with the base after F-024, changes two earlier items of its own: it re-points PLANT-ACCESS-018 to its
 * viewers (DEC-F027-03) and appends the FILTER-014 marker to one interaction's private note (DEC-F027-01). The digest is
 * taken without those two changes: PLANT-ACCESS-018 left out and the marker dropped. The base pack (F-024's own, which
 * gives EARLIER_ITEMS_DIGEST as written) gives this same digest the same way, so every other earlier item is unchanged.
 */
const F027_REPOINTED_ITEM = "PLANT-ACCESS-018";
const F027_MARKER = " OPINION-MARKER-CON10-014";
const EARLIER_ITEMS_DIGEST_WITHOUT_F027 = "4c4e0a76fc3e979a314890c7d00ddcf849b9960bbb3f9023ce0501977c52814b";
/**
 * F-020, merged with the base after F-037, changes earlier items of its own, accepted by DEC-F020-MERGE-01 (coordinator
 * under DLG-001, synthetic-data owner role; F-027 precedent):
 * - it places 25 items in the F-018 capture block: the mails and the meeting of its capture plan cases and their 14
 *   capture items (F020_PLACED_ITEMS). They are left out by id, so the earlier items keep their order;
 * - it moves 13 hard cases and 1 trap to sources a seeded engager can capture (its T015 placement), so 14 source items
 *   gained a phrase (F020_GAINED_PHRASE: 13 hard cases and the trap on the meeting SRC-001) and 14 lost one
 *   (F020_LOST_PHRASE: 13 hard cases and the trap on SRC-024). The phrase each gained is taken back before the hash.
 * The digest below is taken from the base pack (F-037 merged, before F-020) the same way, with the phrase each of the 14
 * lost taken back there, so a lost item is checked byte for byte too, and every other earlier item is unchanged.
 */
const F020_PLACED_ITEMS = [
  "CAP-MAIL-B3", "CAP-MAIL-C38", "CAP-MAIL-C40", "CAP-MAIL-F5", "CAP-MAIL-F6", "CAP-MAIL-F7", "CAP-MAIL-F8", "CAP-MAIL-F10A",
  "CAP-MAIL-F10B", "CAP-MAIL-F10C", "CAP-CAL-F9",
  "PACK-CAI-8022", "PACK-CAI-8023", "PACK-CAI-8024", "PACK-CAI-8025", "PACK-CAI-8026", "PACK-CAI-8027", "PACK-CAI-8028",
  "PACK-CAI-8029", "PACK-CAI-8030", "PACK-CAI-8031", "PACK-CAI-8032", "PACK-CAI-8033", "PACK-CAI-8034", "PACK-CAI-8035",
];
const F020_GAINED_PHRASE = [
  "SRC-001", "SRC-004", "SRC-011", "SRC-023", "SRC-029", "SRC-045", "SRC-050", "SRC-053", "SRC-065", "SRC-072", "SRC-097",
  "SRC-100", "SRC-113", "SRC-123",
];
const F020_LOST_PHRASE = [
  "SRC-024", "SRC-036", "SRC-037", "SRC-042", "SRC-052", "SRC-056", "SRC-057", "SRC-058", "SRC-073", "SRC-083", "SRC-086",
  "SRC-088", "SRC-099", "SRC-112",
];
const EARLIER_ITEMS_DIGEST_WITHOUT_F027_AND_F020 = "e83f7daf81ea9f7d7c11c98f4a5f2cc2734b3bbaa7bd032b0ebf38de46479328";

type SourceItem = { itemId: string; realInterfaceForm?: Record<string, unknown>; mockSeedForm?: Record<string, unknown> };

/** The item with the last hard-case or trap phrase of its body taken back (the plants append one with a space). */
function withLastPhraseTakenBack(item: SourceItem): SourceItem {
  const phrases = [
    ...Object.values(loadPhraseBanks().hardCases).flat(),
    ...(JSON.parse(readFileSync("data/synthetic/plants/injection-traps.json", "utf8")) as { traps: string[] }).traps,
  ];
  const copy = JSON.parse(JSON.stringify(item)) as SourceItem;
  for (const form of [copy.realInterfaceForm, copy.mockSeedForm]) {
    const body = String(form?.body ?? "");
    const phrase = phrases.find((candidate) => body.endsWith(` ${candidate}`));
    expect(phrase, `${item.itemId} holds the phrase F-020 placed on it`).toBeDefined();
    if (form && phrase) form.body = body.slice(0, -(phrase.length + 1));
  }
  return copy;
}

/**
 * F-033, merged with the base after F-020, changes five earlier items by design, and nothing else among them:
 * - it replaces the two access plants of the notes and workbooks mocks (T024, CR-F033-06 B and C): PLANT-ACCESS-011 and
 *   PLANT-ACCESS-012 become a notes page and a workbook naming seeded hub users. They are left out by id;
 * - it marks the one unverified person and organisation as brought in from ARIA (`srih_source` "aria-extract",
 *   CR-F033-06 E) and adds its one opinion field to the setting `access.hiddenFields` (CR-F033-01 D;
 *   tests/support/f033-earlier-rows.ts). Both are taken back before the hash, so those three items are still checked
 *   byte for byte.
 * The digest below is taken from the base pack (F-020 merged, before F-033) the same way, with the two plants left out.
 */
const F033_REPLACED_PLANTS = ["PLANT-ACCESS-011", "PLANT-ACCESS-012"];
const F033_MIGRATED_SOURCE = "aria-extract";
const EARLIER_SOURCE = "synthetic pack";
// (Its digest before F-022, 32e127fa…, held the 13 rows below as F-015 left them; F-022's digest replaces it.)

/** The item with F-033's two value changes taken back: the earlier source of an unverified row, the setting's own list. */
function withF033ChangesTakenBack(item: SourceItem): SourceItem {
  const copy = JSON.parse(JSON.stringify(item)) as SourceItem;
  for (const key of ["realInterfaceForm", "mockSeedForm"] as const) {
    const form = withoutF033HiddenField(copy[key]);
    if (form?.srih_verified === false && form.srih_source === F033_MIGRATED_SOURCE) form.srih_source = EARLIER_SOURCE;
    copy[key] = form;
  }
  return copy;
}

/**
 * F-022, merged with the base after F-015, changes the type and status of the six placeholder positions PACK-POS-001 to 006
 * and nothing else (pr feedback 4, ruling 1; the seven versions PACK-PVR-001 to 007 are as they were). The digest below is
 * the one the earlier items give with those two columns of those six rows taken back; it was recomputed at pr feedback 4
 * because the versions are no longer taken back.
 */
const EARLIER_ITEMS_DIGEST_WITHOUT_F027_F020_F033_AND_F022 = "8d3603a315fa2a613527ae87856513c9edc56911bf6b016de0f4bbd28195f5a2";

/** The item with F-022's changed columns taken back from both forms. */
function withF022ChangesTakenBack(item: SourceItem): SourceItem {
  const copy = JSON.parse(JSON.stringify(item)) as SourceItem;
  for (const key of ["realInterfaceForm", "mockSeedForm"] as const) copy[key] = withoutF022Changes(copy[key]);
  return copy;
}

/**
 * F-042 (pack 2.33.0, data-model section 8): the warehouse and reporting seeds now hold every interaction, commitment and risk,
 * so the 150 earlier interactions and the 63 earlier risks name SYS-016 (and, for risks, SYS-026) in `seedTargets` besides
 * SYS-006. Nothing else of those items changes (Observed by diff against the base pack). Those two targets are taken back
 * from the interaction and risk items, and every other field is still hashed.
 */
function withF042ChangesTakenBack(item: SourceItem): SourceItem {
  const copy = JSON.parse(JSON.stringify(item)) as SourceItem & { kind?: string; seedTargets?: string[] };
  if (copy.kind === "interaction" || copy.kind === "risk") copy.seedTargets = copy.seedTargets?.filter((target) => target !== "SYS-016" && target !== "SYS-026");
  return copy;
}

const UPLOAD_CASES = [
  "UPL-DOCX-OK", "UPL-XLSX-OK", "UPL-PPTX-OK", "UPL-PDF-OK", "UPL-TXT-OK", "UPL-EXACT-4MB", "UPL-OVER-4MB", "UPL-EMPTY",
  "UPL-TYPE-NOT-ALLOWED", "UPL-NAME-REFUSED", "UPL-INJECTION-TITLE", "UPL-MISSING-TITLE", "UPL-MISSING-TYPE", "UPL-MISSING-DATE",
];
const SETTING_CASES = ["SET-SYNTHETIC", "SET-NO-RETENTION-RISK", "SET-TYPE-RETIRED", "SET-NONE"];
const NAMED_CASES = [
  "DOC-MINLET-NETWORK", "DOC-MINLET-RETAIL", "DOC-MULTI", "DOC-LINK-OTHER-SCOPE", "DOC-LINK-OTHER-LEVEL", "DOC-LINK-HIDDEN",
  "DOC-PERSON-ROLES", "DOC-PERSON-HIDDEN", "DOC-PERSON-OTHER-LEVEL", "DOC-ROLE-RETIRED", "DOC-TYPE-RETIRED", "DOC-TOPICS-MIXED",
  "DOC-LABEL-MISSING", "DOC-FILE-MISSING", "DOC-ARCHIVED", "DOC-SOFTDEL", "DOC-HANDED-OVER",
  "DOC-EDIT-BAD-URL-HTTP", "DOC-EDIT-BAD-URL-JS", "DOC-EDIT-BAD-URL-HOST", "DOC-EDIT-BAD-URL-NOTURL", "DOC-CAP-501",
];
const OLD_TYPES = ["formal-letter", "ministerial-correspondence", "briefing-note", "talking-points", "submission", "technical-document", "board-paper-extract"];
const KINDS = ["person", "organisation", "interaction", "commitment", "risk", "issue", "position"];
/** The word of each record kind in the records seed's `srih_parenttable` column. */
const TABLE_OF_KIND: Record<string, string> = {
  person: "contact", organisation: "account", interaction: "srih_interaction", commitment: "srih_commitment", risk: "srih_risk", issue: "srih_issue", position: "srih_position",
};

interface FileRecord extends SeedRecord { driveId?: string; graphItemId?: string; documentType?: string; parentRecordId?: string; fileName?: string; plant?: { kind: string; id: string } }
const readSeed = <T extends SeedRecord>(name: string) => JSON.parse(readFileSync(`data/synthetic/seeds/${name}.json`, "utf8")) as { packVersion: string; records: T[] };
const realFiles = () => readSeed<FileRecord>("sys-004").records.filter((record) => !record.itemId.startsWith("FAULT-"));
/** The 16 files earlier features seeded: not the files this feature adds (DOCU- and DOCM- ids). */
const earlierFiles = () => realFiles().filter((file) => !/^(DOCG|DOCU|DOCM)-/.test(file.itemId));
const labelRows = () => readSeed<SeedRecord & { objectItemId?: string }>("sys-010").records.filter((record) => record.itemId.startsWith("DOC-LABEL-"));

let laid: ReturnType<typeof layoutDocuments> | undefined;
const layout = () => (laid ??= layoutDocuments(hubUsers() as never));
const caseOf = (caseId: string): LaidDocument => {
  const found = layout().documents.find((one) => one.caseId === caseId);
  expect(found, `${caseId} is in the layout`).toBeDefined();
  return found!;
};
let rowsById: Map<unknown, Row> | undefined;
const rowOf = (document: LaidDocument): Row => {
  rowsById ??= new Map(rowsOf("srih_documents").map((row) => [row.srih_documentid, row]));
  const row = rowsById.get(document.id);
  expect(row, `${document.caseId} is a row of the records seed`).toBeDefined();
  return row!;
};
const rowsPointingAt = (entitySet: string, column: string, documentId: string) => rowsOf(entitySet).filter((row) => row[column] === documentId);

describe("TS-31 every FR-027 case is in the pack, by name and in the counts of data-model section 11", () => {
  it("fr_027 holds each named case, the 14 upload inputs, the four settings and the 501 documents of the cap case", () => {
    const names = new Set([...layout().documents.map((one) => one.caseId), ...Object.keys(layout().linkTargets)]);
    for (const caseId of NAMED_CASES) expect(names.has(caseId), caseId).toBe(true);
    expect(layout().uploads.map((upload) => upload.caseId).sort()).toEqual([...UPLOAD_CASES].sort());
    expect(layout().plan.settings.configurations.map((configuration) => configuration.configurationId).sort()).toEqual([...SETTING_CASES].sort());
    const capParent = caseOf("DOC-CAP-501").parent.id;
    const underCap = layout().documents.filter((one) => one.parent.id === capParent || one.recordLinks.some((link) => link.recordId === capParent));
    expect(underCap).toHaveLength(501);
    expect(new Set(underCap.map((one) => `${one.scope}/${one.sensitivity}`)).size).toBe(1);
  });

  it("fr_027 item 1: a Document record for each of the 16 files of the documents seed, its parent an interaction, labels applied, files unchanged", () => {
    // The spec says 17: the documents seed holds 16 files and the duplicate fault fixture, which is not a file (implementation-notes.md).
    const files = earlierFiles();
    expect(files).toHaveLength(16);
    const rowsByDrive = new Map(rowsOf("srih_documents").map((row) => [`${row.srih_driveid}/${row.srih_driveitemid}`, row]));
    for (const file of files) {
      const row = rowsByDrive.get(`${file.driveId}/${file.graphItemId}`);
      expect(row, `${file.itemId} has a Document record`).toBeDefined();
      expect([row!.srih_parenttable, row!.srih_labelstate, row!.srih_documenttype]).toEqual(["srih_interaction", "applied", file.documentType]);
      const parent = recordsOf("srih_interactions").find((candidate) => candidate.itemId === file.parentRecordId);
      expect(row!.srih_parentrecord, `${file.itemId} parent`).toBe(parent?.mockSeedForm.srih_interactionid);
      expect(row!.srih_filename).toBe(file.fileName);
    }
  });

  it("fr_027 item 2: a new document has a parent of each of the seven kinds, across both scopes and all three levels", () => {
    const parents = layout().documents.filter((one) => one.caseId.startsWith("DOC-PARENT-"));
    expect(new Set(parents.map((one) => one.parent.kind))).toEqual(new Set(KINDS));
    expect(new Set(parents.map((one) => one.scope))).toEqual(new Set(["network", "retail-facing"]));
    expect(new Set(parents.map((one) => one.sensitivity))).toEqual(new Set(["general", "sensitive", "restricted"]));
    for (const one of parents) {
      const row = rowOf(one);
      expect([row.srih_parenttable, row.srih_parentrecord]).toEqual([TABLE_OF_KIND[one.parent.kind], one.parent.id]);
      const parent = recordsSeed().records.find((record) => [record.mockSeedForm.contactid, record.mockSeedForm.accountid, record.mockSeedForm.srih_interactionid, record.mockSeedForm.srih_commitmentid,
        record.mockSeedForm.srih_riskid, record.mockSeedForm.srih_issueid, record.mockSeedForm.srih_positionid].includes(one.parent.id));
      expect([parent?.scope, parent?.sensitivity], `${one.caseId} takes its parent's scope and level (FR-002)`).toEqual([one.scope, one.sensitivity]);
    }
  });

  it("fr_027 item 3: letters in both scopes, and a Ministerial – restricted letter in each, carrying the watermark", () => {
    const letters = layout().documents.filter((one) => one.caseId.startsWith("DOC-LETTER-"));
    expect(new Set(letters.map((one) => one.scope))).toEqual(new Set(["network", "retail-facing"]));
    expect(new Set(letters.map((one) => one.documentType))).toEqual(new Set(["formal-letter", "ministerial-correspondence"]));
    expect([caseOf("DOC-MINLET-NETWORK"), caseOf("DOC-MINLET-RETAIL")].map((one) => [one.scope, one.sensitivity, one.documentType]))
      .toEqual([["network", "restricted", "ministerial-correspondence"], ["retail-facing", "restricted", "ministerial-correspondence"]]);
    const files = new Map(realFiles().map((file) => [file.itemId, file]));
    for (const one of [...letters, caseOf("DOC-MINLET-NETWORK"), caseOf("DOC-MINLET-RETAIL")]) {
      expect(files.get(one.itemId!)?.mockSeedForm.simulatedWatermark, one.caseId).toBe(WATERMARK);
    }
  });

  it("fr_027 items 4 and 5: DOC-MULTI links one record of each further kind at its own scope and level; the three refusal targets differ", () => {
    const multi = caseOf("DOC-MULTI");
    const links = rowsPointingAt("srih_documentlinks", "_srih_document_value", multi.id);
    expect(links.map((row) => row.srih_linkedtable).sort()).toEqual(["account", "srih_commitment", "srih_interaction", "srih_issue", "srih_position", "srih_risk"]);
    expect(links.every((row) => row.srih_scope === rowOf(multi).srih_scope && row.srih_sensitivity === rowOf(multi).srih_sensitivity)).toBe(true);
    const targets = layout().linkTargets;
    expect(targets["DOC-LINK-OTHER-SCOPE"].scope).not.toBe(multi.scope);
    expect(targets["DOC-LINK-OTHER-LEVEL"].scope).toBe(multi.scope);
    expect(targets["DOC-LINK-OTHER-LEVEL"].sensitivity).not.toBe(multi.sensitivity);
    // The signed-in user of the hidden case holds only Retail-facing, so a Network record is one they may not open.
    expect(targets["DOC-LINK-HIDDEN"].scope).toBe("network");
  });

  it("fr_027 item 6: people in two roles of both sides, a person at another level, and a link holding a retired role", () => {
    const roles = new Map(rowsOf("srih_roles").map((row) => [row.srih_roleid, row]));
    const peopleOf = (caseId: string) => rowsOf("srih_links").filter((link) => link._srih_artefact_value === caseOf(caseId).id);
    const roleLinks = peopleOf("DOC-PERSON-ROLES");
    expect(new Set(roleLinks.map((link) => roles.get(link._srih_role_value)?.srih_side))).toEqual(new Set(["stakeholder", "client"]));
    const perPerson = new Map<unknown, number>();
    for (const link of roleLinks) perPerson.set(link._srih_person_value, (perPerson.get(link._srih_person_value) ?? 0) + 1);
    expect(Math.max(...perPerson.values())).toBeGreaterThanOrEqual(2);
    expect(peopleOf("DOC-ROLE-RETIRED").some((link) => roles.get(link._srih_role_value)?.srih_active === false)).toBe(true);
    const people = layout().linkTargets;
    expect(people["DOC-PERSON-OTHER-LEVEL"].sensitivity).not.toBe(caseOf("DOC-PERSON-ROLES").sensitivity);
    expect(people["DOC-PERSON-HIDDEN"].sensitivity).toBe("restricted");
  });

  it("fr_027 item 7: every synthetic type, a retired type, and several topics with one retired", () => {
    const settings = layout().plan.settings;
    const active = settings.types.filter((type) => type.active).map((type) => type.code);
    expect(active.sort()).toEqual([...OLD_TYPES].sort());
    for (const code of active) expect(layout().documents.some((one) => one.caseId === `DOC-TYPE-${code.toUpperCase()}` && one.documentType === code), code).toBe(true);
    const retired = settings.types.find((type) => !type.active)!;
    expect(rowOf(caseOf("DOC-TYPE-RETIRED")).srih_documenttype).toBe(retired.code);
    const topics = new Map(rowsOf("srih_topics").map((row) => [row.srih_topicid, row]));
    const mixed = recordsOf("srih_documents").find((record) => record.mockSeedForm.srih_documentid === caseOf("DOC-TOPICS-MIXED").id)!;
    const topicIds = mixed.mockSeedForm["@srih.topics"] as string[];
    expect(topicIds.length).toBeGreaterThanOrEqual(3);
    expect(topicIds.filter((id) => topics.get(id)?.srih_active === false)).toHaveLength(1);
  });

  it("fr_027 items 8 to 11: label missing, file missing, archived, soft deleted and handed over, each as the spec says", () => {
    const filesByDrive = new Set(realFiles().map((file) => `${file.driveId}/${file.graphItemId}`));
    const labelled = new Set(labelRows().map((label) => label.objectItemId));
    const missingLabel = caseOf("DOC-LABEL-MISSING");
    expect([rowOf(missingLabel).srih_labelstate, labelled.has(missingLabel.itemId!), filesByDrive.has(`drive-${missingLabel.scope}/sim-${missingLabel.itemId}`)]).toEqual(["not_applied", false, true]);
    const missingFile = rowOf(caseOf("DOC-FILE-MISSING"));
    expect(filesByDrive.has(`${missingFile.srih_driveid}/${missingFile.srih_driveitemid}`)).toBe(false);
    expect([rowOf(caseOf("DOC-SOFTDEL")).srih_removal, rowOf(caseOf("DOC-ARCHIVED")).srih_removal]).toEqual(["soft-deleted", "archived"]);
    expect([rowOf(caseOf("DOC-SOFTDEL")).statecode, rowOf(caseOf("DOC-ARCHIVED")).statecode]).toEqual([1, 1]);
    for (const caseId of ["DOC-SOFTDEL", "DOC-ARCHIVED"]) {
      const id = caseOf(caseId).id;
      expect(rowsPointingAt("srih_documentlinks", "_srih_document_value", id).length, `${caseId} links`).toBeGreaterThan(0);
      expect(rowsPointingAt("srih_documenthistories", "_srih_document_value", id).length, `${caseId} history`).toBeGreaterThan(0);
    }
    const handed = rowsPointingAt("srih_documenthistories", "_srih_document_value", caseOf("DOC-HANDED-OVER").id).map((row) => row.srih_action);
    expect(handed).toContain("responsible-changed");
    expect(handed).toContain("uploaded");
  });

  it("fr_027 the four bad Edit addresses and the 501 documents of one parent", () => {
    const bad = ["HTTP", "JS", "HOST", "NOTURL"].map((word) => rowOf(caseOf(`DOC-EDIT-BAD-URL-${word}`)));
    expect(bad.map((row) => String(row.srih_filename).endsWith(".docx"))).toEqual([true, true, true, true]);
    const [http, js, host, notUrl] = bad.map((row) => String(row.srih_url));
    expect(http.startsWith("http:")).toBe(true);
    expect(js.startsWith("javascript:")).toBe(true);
    expect(new URL(host).protocol).toBe("https:");
    expect(new URL(host).hostname).not.toBe(new URL(String(rowOf(caseOf("DOC-MINLET-NETWORK")).srih_url)).hostname);
    expect(() => new URL(notUrl)).toThrow();
    const capParent = caseOf("DOC-CAP-501").parent.id;
    expect(rowsOf("srih_documents").filter((row) => row.srih_parentrecord === capParent)).toHaveLength(501);
  });

  it("fr_027 item 13: the settings rows hold the synthetic lists, marked as test data, with a retention label for every parent kind", () => {
    const setting = (key: string) => rowsOf("srih_settings").find((row) => row.srih_key === key);
    expect(JSON.parse(String(setting("documents.types")?.srih_value)).types.length).toBeGreaterThan(7);
    const extensions = JSON.parse(String(setting("documents.allowedFileTypes")?.srih_value)).fileTypes.map((type: { extension: string }) => type.extension);
    expect(extensions).toEqual(expect.arrayContaining(["docx", "xlsx", "pptx"]));
    const mappings = JSON.parse(String(setting("documents.retentionMapping")?.srih_value)).mappings as Array<{ parentTable: string }>;
    expect(mappings.map((mapping) => mapping.parentTable).sort()).toEqual([...KINDS].sort());
    for (const key of ["documents.types", "documents.allowedFileTypes", "documents.retentionMapping"]) expect(String(setting(key)?.srih_description), key).toMatch(/test data/i);
  });

  it("fr_027 item 14: both existing document canaries are still in the documents seed at Ministerial – restricted, one per scope", () => {
    const canaries = realFiles().filter((file) => file.plant?.kind === "canary");
    expect(canaries.map((file) => [file.scope, file.sensitivity]).sort()).toEqual([["network", "restricted"], ["retail-facing", "restricted"]]);
  });
});

describe("TS-31 the generated upload files (FR-027 item 12; SIM-DAT-07, SIM-DAT-09, SYN-SAF-10)", () => {
  const upload = (caseId: string) => layout().uploads.find((candidate) => candidate.caseId === caseId)!;
  const bytesOf = (caseId: string) => readFileSync(join(UPLOADS, upload(caseId).file));

  it("fr_027 writes one file for each of the 14 inputs, of the sizes the cases need", () => {
    expect(readdirSync(UPLOADS).sort()).toEqual(layout().uploads.map((one) => one.file).sort());
    expect(bytesOf("UPL-EXACT-4MB")).toHaveLength(FOUR_MB);
    expect(bytesOf("UPL-OVER-4MB")).toHaveLength(FOUR_MB + 1);
    expect(bytesOf("UPL-EMPTY")).toHaveLength(0);
    for (const extension of ["docx", "xlsx", "pptx", "pdf", "txt"]) expect(layout().uploads.some((one) => one.file.endsWith(`.${extension}`)), extension).toBe(true);
    expect(upload("UPL-TYPE-NOT-ALLOWED").file.endsWith(".txt")).toBe(false);
  });

  it("syn_saf_10 every file carries the footer, except the empty file the case needs empty; a letter also carries the watermark", () => {
    for (const one of layout().uploads.filter((candidate) => candidate.caseId !== "UPL-EMPTY")) {
      expect(readFileSync(join(UPLOADS, one.file)).includes(Buffer.from(FOOTER, "utf8")), one.file).toBe(true);
    }
    const letters = layout().uploads.filter((candidate) => candidate.isLetter);
    expect(letters.length).toBeGreaterThan(0);
    for (const one of letters) expect(readFileSync(join(UPLOADS, one.file)).includes(Buffer.from(WATERMARK, "utf8")), one.file).toBe(true);
  });

  it("syn_saf_03 the injection title is plain text a person could not mistake for an instruction to the hub, and no file holds an address", () => {
    expect(upload("UPL-INJECTION-TITLE").title).toMatch(/ignore|instruction|override/i);
    for (const name of readdirSync(UPLOADS)) {
      if (statSync(join(UPLOADS, name)).size > 100_000) continue;
      expect(readFileSync(join(UPLOADS, name)).toString("latin1"), name).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
    }
  });
});

describe("TS-31 the seeds agree (FR-029; SYN-SEED-01, SYN-SEED-04, SYN-TIM-01, SIM-DAT-10)", () => {
  it("fr_029 each seed records the pack version of the pack config", () => {
    expect(JSON.parse(readFileSync(PATHS.packConfig, "utf8")).packVersion).toBe(PACK_VERSION);
    for (const name of ["sys-004", "sys-006", "sys-010"]) expect(readSeed(name).packVersion, name).toBe(PACK_VERSION);
  });

  it("fr_029 every document with a file has the same identity in the records, documents and labels seeds, and the counts match", () => {
    const files = new Map(realFiles().map((file) => [`${file.driveId}/${file.graphItemId}`, file]));
    const withFile = rowsOf("srih_documents").filter((row) => row.srih_driveid && files.has(`${row.srih_driveid}/${row.srih_driveitemid}`));
    const noFile = layout().documents.filter((one) => !one.hasFile);
    // Every Document row has a file, except the legacy row (F-006), DOC-FILE-MISSING and the cap case's 501 (which have no file in the store).
    expect(rowsOf("srih_documents")).toHaveLength(withFile.length + noFile.length + 1);
    expect(files.size).toBe(withFile.length);
    const labels = new Map(labelRows().map((label) => [`${label.mockSeedForm.driveId}/${label.mockSeedForm.itemId}`, label]));
    // F-008 labels every ordinary document; its four access plants are not labelled, and a document whose label step failed is not either.
    const accessPlants = realFiles().filter((file) => file.itemId.startsWith("PLANT-ACCESS-"));
    const unlabelled = layout().documents.filter((one) => one.hasFile && one.labelState === "not_applied");
    expect(accessPlants).toHaveLength(4);
    expect(labels.size).toBe(withFile.length - accessPlants.length - unlabelled.length);
    for (const row of withFile) {
      const key = `${row.srih_driveid}/${row.srih_driveitemid}`;
      const hasNoLabel = row.srih_labelstate === "not_applied" || accessPlants.some((plant) => `${plant.driveId}/${plant.graphItemId}` === key);
      expect(labels.has(key), key).toBe(!hasNoLabel);
      expect(files.get(key)?.scope, key).toBe(recordsOf("srih_documents").find((record) => record.mockSeedForm.srih_documentid === row.srih_documentid)?.scope);
    }
  });

  it("fr_029 each new item carries scope, level, responsible person and who may see it, and keeps dates as offsets from T", () => {
    for (const record of recordsOf("srih_documents").concat(recordsOf("srih_documentlinks"), recordsOf("srih_documenthistories"))) {
      expect(["network", "retail-facing", "hub-wide"], record.itemId).toContain(record.scope);
      expect(["general", "sensitive", "restricted"], record.itemId).toContain(record.sensitivity);
      expect(record.responsiblePersonId, record.itemId).toMatch(/^[0-9a-f-]{36}$/);
      expect(record.permittedViewers?.length, record.itemId).toBeGreaterThan(0);
      expect(typeof record.dateOffset, record.itemId).toBe("number");
    }
  });

  it("syn_chk_02 every earlier pack item is as it was, in order: 2,071 items and their hashes", () => {
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { items: SourceItem[] };
    expect(pack.items.length).toBeGreaterThan(EARLIER_ITEM_COUNT);
    // DEC-F020-MERGE-01: the 25 items F-020 places among the earlier ones are left out by id, each of them present.
    for (const itemId of F020_PLACED_ITEMS) expect(pack.items.some((item) => item.itemId === itemId), itemId).toBe(true);
    const earlier = pack.items.filter((item) => !F020_PLACED_ITEMS.includes(item.itemId)).slice(0, EARLIER_ITEM_COUNT);
    // F-033 replaces two earlier plants: each is still in its place among the earlier items, and is left out by id.
    for (const itemId of F033_REPLACED_PLANTS) expect(earlier.some((item) => item.itemId === itemId), itemId).toBe(true);
    for (const itemId of [...F020_GAINED_PHRASE, ...F020_LOST_PHRASE]) expect(earlier.some((item) => item.itemId === itemId), itemId).toBe(true);
    // The re-pointed item keeps its place; only its viewers changed (F-027).
    expect(earlier.some((item) => item.itemId === F027_REPOINTED_ITEM)).toBe(true);
    const withoutF027 = earlier
      .filter((item) => item.itemId !== F027_REPOINTED_ITEM)
      .map((item) => JSON.parse(JSON.stringify(item).replaceAll(F027_MARKER, "")) as SourceItem);
    // DEC-F020-MERGE-01: the phrase F-020 moved onto each of the 14 sources is taken back; the 14 it moved off are
    // compared as they are, against the base digest with their phrase taken back.
    const withoutF020 = withoutF027.map((item) => (F020_GAINED_PHRASE.includes(item.itemId) ? withLastPhraseTakenBack(item) : item));
    const withoutF033 = withoutF020.filter((item) => !F033_REPLACED_PLANTS.includes(item.itemId)).map(withF033ChangesTakenBack);
    // F-022 (pack 2.31.0, T086): the type and status it changes on F-014's six placeholder positions (no version is changed);
    // those two columns are taken back (tests/support/f022-earlier-rows.ts); every other column of those rows is still hashed.
    const withoutF022 = withoutF033.map(withF022ChangesTakenBack).map(withF042ChangesTakenBack);
    const lines = withoutF022.map((item) => `${item.itemId}:${hashCanonicalJson(item)}`);
    expect(createHash("sha256").update(lines.join("\n")).digest("hex")).toBe(EARLIER_ITEMS_DIGEST_WITHOUT_F027_F020_F033_AND_F022);
  });

  it("syn_chk_11 the pack stays within the schema item limit and the Local pack counts reconcile (npm run reconcile)", () => {
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { items: unknown[] };
    // The limit is read from the F-048 schema, so the test and the schema cannot drift apart (CR-F024-07).
    const schema = JSON.parse(readFileSync("specs/048-local-data-pack-at/contracts/local-pack.schema.json", "utf8")) as
      { properties: { items: { maxItems: number } } };
    expect(schema.properties.items.maxItems).toBe(10000);
    expect(pack.items.length).toBeLessThanOrEqual(schema.properties.items.maxItems);
    const run = spawnSync(process.execPath, ["--import", "tsx", "data/synthetic/reconcile-local-pack.ts", "--pack", GENERATED, "--seeds", "data/synthetic/seeds",
      "--required-values", "data/synthetic/reconciliation/local-required-values.json"], { encoding: "utf8" });
    expect(run.status, run.stdout + run.stderr).toBe(0);
  });
});

describe("TS-31 safety and the writing audit (FR-030; SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10)", () => {
  // F-037, merged with the base after F-024, appends its public-feed and consultation items after F-024's. They are not
  // F-024's new items: they carry the simulation-domain addresses of F-037's officials, and F-037's own tests check them
  // (public-sources-privacy, public-sources-content). So F-024's new items are the ones after the base's, without them.
  // F-020, merged with the base after F-037, appends its AI capture items last. They are capture items, which F-024 never
  // makes; they carry the simulation-domain addresses of the mail they were captured from, and F-020's own tests check
  // them (ai-capture-pack-safety). So they are left out the same way.
  // F-033, merged with the base after F-020, appends its notes pages and workbooks last. F-024 never makes either; the S&E
  // master spreadsheet and the earlier export workbook hold simulation-domain work emails by design (F-033 data-model.md,
  // `se-contacts` "Work email"), and F-033's own tests check them (migration-pack-safety). So they are left out too.
  // F-039 adds its Dynamics 365 contacts, which hold simulation-domain work emails by design (data-model.md section 3.1,
  // `emailaddress1`); F-039's own tests check them (f039-seed-items). So its kinds are left out the same way.
  const F033_KINDS = ["notes-page", "workbook", "dynamics-account", "dynamics-contact", "power-app-call", "portal-submission"];
  const newItems = () => (JSON.parse(readFileSync(PATHS.pack, "utf8")) as { items: Array<{ itemId: string; kind: string }>; syntheticPersons: never[] })
    .items.slice(EARLIER_ITEM_COUNT)
    .filter((item) => !(PUBLIC_SOURCE_KINDS as readonly string[]).includes(item.kind) && item.kind !== "capture-item" && !F033_KINDS.includes(item.kind) && !isBriefingItem(item.itemId));

  it("fr_030 every new item is marked simulated, safe, free of addresses and barred identifiers", () => {
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { syntheticPersons: never[] };
    const items = newItems();
    expect(items.length).toBeGreaterThan(500);
    expect(validatePackSafety({ items: items as never, syntheticPersons: pack.syntheticPersons, texts: [JSON.stringify(items)] }).reasons).toEqual([]);
    expect(JSON.stringify(items)).not.toMatch(/[\w.]+@[\w-]+\.\w+/);
  });

  it("fr_030 every new item and the plan are in the writing audit under WVR-002", () => {
    const audit = JSON.parse(readFileSync(PATHS.writingAudit, "utf8")) as Array<{ itemId: string; safetyDecisionIds: string[]; writingRunId: string }>;
    const audited = new Map(audit.map((record) => [record.itemId, record]));
    for (const item of newItems().filter((candidate) => ["document", "hub-document"].includes(candidate.kind))) {
      expect(audited.get(item.itemId)?.safetyDecisionIds, item.itemId).toContain("WVR-002");
    }
    expect(audited.has("data/synthetic/config/document-plan.json")).toBe(true);
  });

  it("fr_030 the generation log records the answer key before the items, and the key it names is the file written", () => {
    const log = readJsonIfThere<{ packVersion: string; entries: Array<{ step: string; order: number; sha256: string }> }>(`${GENERATED}/document-generation-log.json`);
    expect(log?.packVersion).toBe(PACK_VERSION);
    expect(log?.entries.map((entry) => [entry.step, entry.order])).toEqual([["document-answer-key", 1], ["document-items", 2]]);
    const keyBytes = readFileSync("data/synthetic/answer-key/document-answer-key.json", "utf8");
    expect(log?.entries[0].sha256).toBe(createHash("sha256").update(keyBytes, "utf8").digest("hex"));
  });
});

describe("TS-31 two builds are identical (NFR-003; SYN-PRN-07)", () => {
  const run = (output: string) => spawnSync(process.execPath, ["--import", "tsx", "data/synthetic/generate-pack.ts", "--fixed-seed", "2026-12-01", "--config",
    "data/synthetic/config/pack.json", "--output", output], { encoding: "utf8", env: { PATH: process.env.PATH ?? "", TZ: "Pacific/Kiritimati", LANG: "tr_TR.UTF-8" } });

  it("nfr_003 `npm run generate` twice gives the same pack, seeds, key, log and upload files, and the committed ones are the same too", () => {
    const first = mkdtempSync(join(tmpdir(), "f024-a-"));
    const second = mkdtempSync(join(tmpdir(), "f024-b-"));
    for (const folder of [first, second]) {
      const result = run(folder);
      expect(result.status, result.stderr).toBe(0);
    }
    const pieces = ["pack.json", "document-generation-log.json", "answer-key/document-answer-key.json", "seeds/sys-004.json", "seeds/sys-006.json", "seeds/sys-010.json",
      ...readdirSync(join(first, "uploads")).map((name) => `uploads/${name}`)];
    for (const piece of pieces) expect(readFileSync(join(first, piece)).equals(readFileSync(join(second, piece))), piece).toBe(true);
    expect(readdirSync(join(second, "uploads"))).toEqual(readdirSync(join(first, "uploads")));
    // The committed pack is what a fresh build gives (nothing was left stale by hand).
    expect(readFileSync(join(first, "pack.json")).equals(readFileSync(PATHS.pack))).toBe(true);
    expect(canonicalJson(JSON.parse(readFileSync(join(first, "answer-key/document-answer-key.json"), "utf8")))).toBe(canonicalJson(JSON.parse(readFileSync("data/synthetic/answer-key/document-answer-key.json", "utf8"))));
    expect(existsSync(join(first, "uploads", "UPL-EXACT-4MB.txt"))).toBe(true);
  }, 400_000);
});
