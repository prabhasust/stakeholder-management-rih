// T004 (TS-07 unit part; FR-007, FR-020, FR-022; CR-F016-02 part A). Written first: it fails until T008 adds the
// draft rule to F-006. Another user's draft interaction is not openable for view, edit, delete or approve, for any
// role; it is answered as missing, never as refused. The owner's own draft is decided as any interaction is. A link
// whose artefact is another user's draft is dropped. `access-reads` sends `draftOwner` on every interaction list
// and search, so the store can leave other people's drafts out too (RS-20 is the mock's copy).
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_RIGHTS, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { AccessWorld, accessCallerFor } from "../support/access-world";

const ME = "00000000-0000-4000-8000-00000000d001";
const COLLEAGUE = "00000000-0000-4000-8000-00000000d002";
const ROLES = Object.keys(ROLE_RIGHTS) as RoleId[];
const ACTIONS: Action[] = ["view", "edit", "delete", "approve"];

/** A user holding one role, in the network scope and cleared to restricted, so only the draft rule decides. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [],
  };
}

// ASSUMPTION (T004): the draft rule reads `status` and `responsiblePerson` of the facts already there. A link names
// the draft it points at through `linkedDraftOwner`, which the record-facts reader sets from the artefact (T008).
const interaction = (status: string, responsiblePerson: string): RecordFacts => ({
  table: "srih_interaction", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson,
  status, hasParent: false, isLink: false,
});
const linkToDraft = (draftOwner: string): RecordFacts => ({
  table: "srih_link", kindClass: "business", scope: "network", sensitivity: "general", hasParent: true, isLink: true,
  linkedDraftOwner: draftOwner,
} as RecordFacts);

describe("TS-07 another user's draft is missing for every role and action (CR-F016-02 A)", () => {
  for (const role of ROLES) {
    for (const action of ACTIONS) {
      it(`fr_020 ${role} ${action} on a colleague's draft is not_found`, () => {
        expect(decideAction(holding(role), action, interaction("draft", COLLEAGUE))).toMatchObject({ allowed: false, reason: "not_found", receipt: "scope" });
      });
    }
  }

  it("fr_020 the answer is the same as for an interaction that does not exist, whatever the role", () => {
    const missing = decideAction(holding("se_lead"), "view", { ...interaction("draft", COLLEAGUE), scope: undefined, sensitivity: undefined });
    const draft = decideAction(holding("se_lead"), "view", interaction("draft", COLLEAGUE));
    expect(draft.allowed).toBe(false);
    expect(missing.allowed).toBe(false);
    expect(draft.receipt).toBe(missing.receipt);
  });
});

describe("TS-07 the owner's own draft is decided as any interaction is", () => {
  for (const role of ROLES) {
    for (const action of ACTIONS) {
      it(`fr_020 ${role} ${action} on their own draft is decided as on their own confirmed interaction`, () => {
        const draft = decideAction(holding(role), action, interaction("draft", ME));
        const confirmed = decideAction(holding(role), action, interaction("confirmed", ME));
        expect(draft.allowed).toBe(confirmed.allowed);
      });
    }
  }

  it("fr_020 a colleague's confirmed interaction is decided normally (the rule is for drafts only)", () => {
    expect(decideAction(holding("se_lead"), "view", interaction("confirmed", COLLEAGUE)).allowed).toBe(true);
  });
});

describe("TS-07 a link whose artefact is another user's draft is dropped", () => {
  for (const role of ROLES) {
    it(`fr_020 ${role} may not view a link to a colleague's draft`, () => {
      expect(decideAction(holding(role), "view", linkToDraft(COLLEAGUE))).toMatchObject({ allowed: false, reason: "not_found" });
    });
  }

  it("fr_020 the owner still sees a link to their own draft", () => {
    expect(decideAction(holding("se_lead"), "view", linkToDraft(ME)).allowed).toBe(true);
  });
});

describe("TS-07 access-reads sends draftOwner on every interaction list and search", () => {
  function recordsSeenByTheStore() {
    const world = new AccessWorld();
    const base = world.store.port();
    const lists: Array<{ table: string; query: Record<string, unknown> }> = [];
    const searches: Array<Record<string, unknown> | undefined> = [];
    const watching = {
      ...base,
      listRecords: (...args: Parameters<typeof base.listRecords>) => { lists.push({ table: args[1], query: args[2] as Record<string, unknown> }); return base.listRecords(...args); },
      searchRecords: (...args: Parameters<typeof base.searchRecords>) => { searches.push(args[2] as Record<string, unknown> | undefined); return base.searchRecords(...args); },
    };
    return { world, watching, lists, searches };
  }

  async function asSeededUser() {
    const { createAccessControlledRecords } = await import("../../services/bff/src/access/access-controlled-records");
    const { createAccessSettingsReader } = await import("../../services/bff/src/access/access-settings-reader");
    const { createAccessDiagnostics } = await import("../../services/bff/src/logging/access-diagnostics");
    const { createRecordsGateway } = await import("../../services/bff/src/records/records-gateway");
    const seen = recordsSeenByTheStore();
    const user = seededUsers().find((candidate) => candidate.roles.includes("engager"));
    if (!user) throw new Error("The seeded users hold no engager.");
    const access = createAccessControlledRecords({
      gateway: createRecordsGateway(seen.watching), settingsReader: createAccessSettingsReader(), accessLog: seen.world.accessLog,
      sendEvents: async () => undefined, diagnostics: createAccessDiagnostics(() => undefined),
    }).forCaller(accessCallerFor(user));
    return { access, user, ...seen };
  }

  it("fr_020 a list of interactions carries draftOwner = the caller, whatever else the caller asked", async () => {
    const { access, user, lists } = await asSeededUser();
    await access.list("interaction", { fields: ["subject"], where: { status: "confirmed" } });
    const asked = lists.filter((entry) => entry.table === "interaction");
    expect(asked.length).toBeGreaterThan(0);
    for (const entry of asked) expect(entry.query.draftOwner, JSON.stringify(entry.query)).toBe(user.hubUserId);
  });

  it("fr_020 a caller cannot choose another draftOwner: the hub sets it from the verified token", async () => {
    const { access, user, lists } = await asSeededUser();
    await access.list("interaction", { fields: ["subject"], draftOwner: "00000000-0000-4000-8000-00000000d099" } as never);
    expect(lists.filter((entry) => entry.table === "interaction").every((entry) => entry.query.draftOwner === user.hubUserId)).toBe(true);
  });

  it("fr_020 a search sends draftOwner = the caller", async () => {
    const { access, user, searches } = await asSeededUser();
    await access.search("synthetic", { top: 5 });
    expect(searches.length).toBeGreaterThan(0);
    for (const options of searches) expect(options?.draftOwner).toBe(user.hubUserId);
  });

  it("fr_020 a list of another table is unchanged: it carries no draftOwner", async () => {
    const { access, lists } = await asSeededUser();
    await access.list("organisation", { fields: ["name"] });
    expect(lists.filter((entry) => entry.table === "organisation").every((entry) => !("draftOwner" in entry.query))).toBe(true);
  });
});
