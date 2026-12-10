// T005 (FR-016, FR-018, FR-026; CR-F016-04 parts B and C). F-013's generic record doors keep filtering an interaction by
// its type code (the code now comes from the `interaction.types` setting, so the doors must not assume the six
// defaults), and never filter or sort on `removal` (a removed interaction leaves a list by `state`, not by a filter a
// user could set: the restore list is F-016's own door). F-013's quick create lists "Log an interaction" only for a
// role that may create. The quick-create part is written first: it fails until T009 registers the entry.
// Test data: the interactions are the pack's records seed; the users are the seeded users.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { grantCoversTable, ROLE_RIGHTS } from "../../packages/access-model";
import { allowedQuickCreates, useQuickCreateEntries } from "../../apps/web/src/shared/records/quick-create-registry";
import { allListPages, callBackend, listDoor } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { seedRowsOf } from "../support/register-store-harness";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A seeded S&E lead who holds both team scopes at every level, so the seed's confirmed interactions are all theirs to see. */
function wideReader() {
  const reader = seededUsers().find((user) => user.roles.includes("se_lead") && user.scopes.length === 2
    && Object.values(user.clearance).every((level) => level === "restricted"));
  if (!reader) throw new Error("The seeded users hold no S&E lead in both scopes cleared to restricted.");
  return reader;
}

describe("FR-018 the generic doors filter an interaction by type code", () => {
  it("fr_018 filter[interactionType] gives every seeded confirmed interaction of that code, and only interactions of that code", async () => {
    const token = await system.tokenFor(wideReader().hubUserId);
    const confirmed = seedRowsOf("srih_interactions").filter((row) => row.mockSeedForm.srih_status === "confirmed" && row.mockSeedForm.statecode === 0);
    const code = "meeting";
    const expected = confirmed.filter((row) => row.mockSeedForm.srih_interactiontype === code).map((row) => row.mockSeedForm.srih_interactionid as string).sort();
    expect(expected.length, "the pack holds interactions of this type").toBeGreaterThan(0);

    const pages = await allListPages(system, token, "interaction", { fields: ["subject", "interactionType"], filter: { interactionType: code }, pageSize: 100 });
    const rows = pages.flat();
    // "At least": a draft of someone else shows here until F-006's draft rule (T008) leaves it out; that rule is TS-07's.
    expect(rows.map((row) => row.id)).toEqual(expect.arrayContaining(expected));
    for (const row of rows) expect(row.fields.interactionType).toBe(code);
  });

  it("fr_018 a code that is not a type of the list is a filter with no rows, not an error (the list is a setting, not an enum)", async () => {
    const token = await system.tokenFor(wideReader().hubUserId);
    const reply = await listDoor(system, token, "interaction", { fields: ["subject"], filter: { interactionType: "site-visit" } });
    expect(reply.status).toBe(200);
    expect(reply.body.records).toEqual([]);
  });
});

describe("FR-016 the generic doors do not filter or sort on removal", () => {
  it("fr_016 filter[removal] is refused 400 naming the filter, before the store is asked", async () => {
    const token = await system.tokenFor(wideReader().hubUserId);
    const reply = await listDoor(system, token, "interaction", { fields: ["subject"], filter: { removal: "soft-deleted" } });
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "filter" });
    expect(system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId)).toEqual([]);
  });

  it("fr_016 sort=removal is refused 400 naming the sort", async () => {
    const token = await system.tokenFor(wideReader().hubUserId);
    const reply = await listDoor(system, token, "interaction", { fields: ["subject"], sort: "removal" });
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "sort" });
  });

  it("fr_016 removal is not a field a record page asks for through the generic door", async () => {
    const token = await system.tokenFor(wideReader().hubUserId);
    const reply = await callBackend(system, token, "GET", "/api/v1/records/interaction?fields=subject,removal");
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ field: "fields" });
  });

  it("fr_016 a removed interaction is left out of a generic list, as any archived record is", async () => {
    const token = await system.tokenFor(wideReader().hubUserId);
    const archivedInSeed = seedRowsOf("srih_interactions").filter((row) => row.mockSeedForm.statecode === 1).map((row) => row.mockSeedForm.srih_interactionid);
    const rows = (await allListPages(system, token, "interaction", { fields: ["subject"], pageSize: 100 })).flat();
    for (const id of archivedInSeed) expect(rows.map((row) => row.id)).not.toContain(id);
  });
});

describe("FR-025 the quick create lists Log an interaction only for a role that may create", () => {
  // The registration is F-016's: `registerInteractionPages` in the feature's own registrations file, as F-014's
  // `registerRegisterPages` is (ASSUMPTION, T005; T009 adds the file with the quick-create entry, T018 the rest).
  async function labelsFor(actions: Parameters<typeof allowedQuickCreates>[1]): Promise<string[]> {
    // Loaded by its file address, so the type check does not need the file before T009 writes it.
    const registrations = await import(pathToFileURL(resolve("apps/web/src/features/interactions/interaction-registrations.tsx")).href);
    const unregister = (registrations as unknown as { registerInteractionPages: () => () => void }).registerInteractionPages();
    try {
      const Entries = () => createElement("span", null, allowedQuickCreates(useQuickCreateEntries(), actions).map((entry) => entry.label).join("|"));
      return renderToStaticMarkup(createElement(Entries)).replace(/<[^>]+>/g, "").split("|").filter(Boolean);
    } finally {
      unregister();
    }
  }

  it("fr_025 the entry is class business and the label is Log an interaction", async () => {
    expect(await labelsFor({ business: ["view", "create"] })).toContain("Log an interaction");
  });

  it("fr_025 for each seeded user, the entry is listed exactly when their roles hold create on the business class", async () => {
    for (const user of seededUsers()) {
      const mayCreate = user.roles.some((role) => ROLE_RIGHTS[role as keyof typeof ROLE_RIGHTS].create.some((grant) => grant.kindClass === "business" && grantCoversTable(grant, undefined)));
      const token = await system.tokenFor(user.hubUserId);
      const access = await callBackend(system, token, "GET", "/api/v1/me/access");
      // A role the hub gives no access to at all (a board report reader, say) is refused 403 by `/me/access`: it has no
      // actions, so the header lists nothing for it.
      expect([200, 403], user.personaKey).toContain(access.status);
      const labels = await labelsFor(access.status === 200 ? access.body.actions : {});
      expect(labels.includes("Log an interaction"), `${user.personaKey} (${user.roles.join(",")})`).toBe(mayCreate);
    }
  }, 120_000);

  it("fr_025 with no create on business, nothing is listed", async () => {
    expect(await labelsFor({ business: ["view"], configuration: ["view", "create"] })).not.toContain("Log an interaction");
  });
});
