// T028 (TS-22; FR-024, FS-INT-05): choosing a source on the form. `listSourceDocuments` offers only documents in folders
// the signed-in user may open; saving with a source the user cannot open now is 400 naming `source` and saves nothing;
// a pasted link to the user's own email is accepted. Expected outcomes are read from the answer key (FR-032).
//
// Written first: it fails until T029 builds the list door, the source check on save and the gateway wiring.
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userMayAct } from "../../data/synthetic/access-answer-key";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionContractErrors } from "../support/interaction-doors";
import { interactionWrites, newInteractionBody, storedInteraction } from "../support/interaction-writes";
import { hubUser } from "../support/register-doors";

const KEY_PATH = "data/synthetic/answer-key/interaction-answer-key.json";

interface KeyFile {
  entries: Array<{ seededUser: string; sources?: Array<{ interaction: string; outcome: string }> }>;
  sources: Array<{ interactionId: string; sourceType: string }>;
}
const keyFile = (): KeyFile => {
  if (!existsSync(KEY_PATH)) throw new Error(`${KEY_PATH} is missing: run npm run generate.`);
  return JSON.parse(readFileSync(KEY_PATH, "utf8")) as KeyFile;
};
/** The key's document sources, with who may and may not open each. */
const documentCases = () => {
  const documents = new Set(keyFile().sources.filter((source) => source.sourceType === "document").map((source) => source.interactionId));
  return keyFile().entries.flatMap((entry) => (entry.sources ?? [])
    .filter((source) => documents.has(source.interaction)).map((source) => ({ seededUser: entry.seededUser, ...source })));
};

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const listFor = async (hubUserId: string): Promise<DoorReply> =>
  callBackend(system, await system.tokenFor(hubUserId), "GET", "/api/v1/interactions/source-documents");
const linkOf = (interaction: string): string => String(storedInteraction(system, interaction)?.sourceLink);
const storedInteractionCount = () => system.records.readRows("srih_interactions").length;

describe("TS-22 listSourceDocuments lists only documents in folders the user may open", () => {
  it("fr_024 each document in the key is listed for a user who may open it, and never for one who may not", async () => {
    expect(documentCases().length).toBeGreaterThan(0);
    // Both halves of the title must really be checked: a run where every page is cut short would prove nothing.
    const checked = { listed: 0, kept: 0 };
    for (const entry of documentCases()) {
      const reply = await listFor(entry.seededUser);
      const label = `${entry.seededUser} ${entry.interaction}`;
      expect(reply.status, label).toBe(200);
      expect(interactionContractErrors("SourceDocumentPage", reply.body), label).toEqual([]);
      const links = (reply.body.documents as Array<{ sourceLink: string }>).map((document) => document.sourceLink);
      // Not opened is "not yours", or "gone" when the user who cannot read it is the owner.
      if (entry.outcome === "source_not_yours" || entry.outcome === "source_gone") {
        expect(links, label).not.toContain(linkOf(entry.interaction));
        checked.kept += 1;
      } else if (entry.outcome === "opened" && reply.body.complete === true) {
        // A page that is not complete may leave an openable document off; the form then asks for its link.
        expect(links, label).toContain(linkOf(entry.interaction));
        checked.listed += 1;
      }
    }
    expect(checked.listed, "a document listed for a user who may open it").toBeGreaterThan(0);
    expect(checked.kept, "a document kept from a user who may not").toBeGreaterThan(0);
  }, 120_000);

  it("fr_024 the list is newest first, header fields only, and every entry can be chosen", async () => {
    const entry = documentCases().find((candidate) => candidate.outcome === "opened")!;
    const reply = await listFor(entry.seededUser);
    const documents = reply.body.documents as Array<Record<string, string>>;
    expect(documents.length).toBeGreaterThan(0);
    expect(documents.length).toBeLessThanOrEqual(100);
    const dates = documents.map((document) => Date.parse(document.date));
    expect(dates).toEqual([...dates].sort((first, second) => second - first));
    for (const document of documents) expect(Object.keys(document).sort()).toEqual(["date", "documentType", "fileName", "sourceLink"]);
    const chosen = await interactionWrites.create(system, await system.tokenFor(entry.seededUser),
      newInteractionBody(entry.seededUser, { source: { sourceType: "document", reference: documents[0].sourceLink } }));
    expect(chosen.status).toBe(201);
  });

  it("fr_024 a user who is not signed in is refused 401", async () => {
    expect((await callBackend(system, undefined, "GET", "/api/v1/interactions/source-documents")).status).toBe(401);
  });

  it("fr_024 a user whose roles let them view no document is refused 403", async () => {
    // Every seeded user holds some role, so the case is a role with no view of business records (the access answer key).
    const noView = seededUsers().find((user) => !userMayAct(hubUser(user.hubUserId), "view", "srih_documents", true));
    expect(noView, "the pack holds a user who may view no document").toBeDefined();
    const reply = await listFor(noView!.hubUserId);
    expect(reply.status, reply.text).toBe(403);
    expect(reply.body).not.toHaveProperty("documents");
  });
});

describe("TS-22 saving with a source", () => {
  it("fr_024 a document the user may not open is 400 naming source, and nothing is saved", async () => {
    // Another user opens the same document, so it exists and is only hidden from this one.
    const openedBySomeone = new Set(documentCases().filter((entry) => entry.outcome === "opened").map((entry) => entry.interaction));
    const hidden = documentCases().find((entry) => entry.outcome !== "opened" && entry.outcome !== "not_found" && openedBySomeone.has(entry.interaction))!;
    expect(hidden, "a user who may not open a seeded document").toBeDefined();
    const before = storedInteractionCount();
    const reply = await interactionWrites.create(system, await system.tokenFor(hidden.seededUser),
      newInteractionBody(hidden.seededUser, { source: { sourceType: "document", reference: linkOf(hidden.interaction) } }));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("source");
    expect(storedInteractionCount()).toBe(before);
  });

  it("fr_024 a pasted link to the user's own email is accepted, and View source then opens it", async () => {
    const own = keyFile().entries.flatMap((entry) => (entry.sources ?? []).map((source) => ({ seededUser: entry.seededUser, ...source })))
      .find((entry) => entry.outcome === "opened" && keyFile().sources.some((source) => source.interactionId === entry.interaction && source.sourceType === "email"))!;
    const token = await system.tokenFor(own.seededUser);
    const link = `https://outlook.office.com/mail/id/${encodeURIComponent(linkOf(own.interaction))}`;
    const created = await interactionWrites.create(system, token, newInteractionBody(own.seededUser, { source: { sourceType: "email", reference: link } }));
    expect(created.status).toBe(201);
    const viewed = await callBackend(system, token, "GET", `/api/v1/interactions/${created.body.id}/source`);
    expect(viewed.body.outcome).toBe("opened");
  });

  it("fr_024 a change can set a source, and null takes it away", async () => {
    const own = keyFile().entries.flatMap((entry) => (entry.sources ?? []).map((source) => ({ seededUser: entry.seededUser, ...source })))
      .find((entry) => entry.outcome === "opened" && keyFile().sources.some((source) => source.interactionId === entry.interaction && source.sourceType === "email"))!;
    const token = await system.tokenFor(own.seededUser);
    const created = await interactionWrites.create(system, token, newInteractionBody(own.seededUser));
    expect(created.status).toBe(201);
    const set = await interactionWrites.update(system, token, created.body.id,
      { source: { sourceType: "email", reference: linkOf(own.interaction) } }, { version: created.body.version });
    expect(set.status, set.text).toBe(200);
    expect((await interactionWrites.get(system, token, created.body.id)).body.source).toEqual({ sourceType: "email" });
    const cleared = await interactionWrites.update(system, token, created.body.id, { source: null }, { version: set.body.version });
    expect(cleared.status, cleared.text).toBe(200);
    expect((await interactionWrites.get(system, token, created.body.id)).body.source).toBeNull();
  });

  it("fr_024 a change to a source the user cannot open is 400 naming source, and the interaction is as it was", async () => {
    const stranger = keyFile().entries.flatMap((entry) => (entry.sources ?? []).map((source) => ({ seededUser: entry.seededUser, ...source })))
      .find((entry) => entry.outcome === "source_not_yours" && keyFile().sources.some((source) => source.interactionId === entry.interaction && source.sourceType === "email"))!;
    const token = await system.tokenFor(stranger.seededUser);
    const created = await interactionWrites.create(system, token, newInteractionBody(stranger.seededUser));
    const refused = await interactionWrites.update(system, token, created.body.id,
      { source: { sourceType: "email", reference: linkOf(stranger.interaction) } }, { version: created.body.version });
    expect(refused.status).toBe(400);
    expect(refused.body.field).toBe("source");
    expect((await interactionWrites.get(system, token, created.body.id)).body.source).toBeNull();
  });
});
