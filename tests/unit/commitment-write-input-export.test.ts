// F-020 T050 (CR-F020-05; FR-021, FS-COM-01): F-020 creates a commitment through F-021's own rules, not a copy of them. These tests
// say what `checkAndBuildNewCommitment` does with a new commitment's body: the title and made-by checks, the owner rule
// `mayOwnRecord`, the source interaction, the people with their roles and the create decision, then the writes (the commitment, a
// link for each person and the three first history rows). A caller passes the ids, so a fixed id gives a fixed commitment.
// F-021's door behaves as before (tests/system/commitment-create.test.ts and the other commitment suites stay green).
// Written before the code (T051): it fails until the function is exported.
import { describe, expect, it, vi } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import { canberraDateOf } from "../../packages/commitment-rules";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

// A refused decision is logged through F-006; the log itself is not what is tested here.
vi.mock("../../services/bff/src/access/access-logging-steps", async (original) => ({
  ...(await original<typeof import("../../services/bff/src/access/access-logging-steps")>()),
  refuse: async (_request: unknown, operation: string) => ({ status: "failure", operation, error: { category: "not_allowed", retryable: false }, durationMilliseconds: 0, retryCount: 0 }),
}));

import { checkAndBuildNewCommitment } from "../../services/bff/src/api/commitment-write-doors";

const ME = "00000000-0000-4000-8000-00000000f051";
const COLLEAGUE = "00000000-0000-4000-8000-00000000f052";
const INTERACTION = "00000000-0000-4000-8000-00000000f053";
const PERSON = "00000000-0000-4000-8000-00000000f054";
const ROLE = "00000000-0000-4000-8000-00000000f055";
const COMMITMENT = "00000000-0000-4000-8000-00000000f056";
const NOW = new Date("2026-12-10T03:00:00Z");

/** A user holding one role in the network scope, cleared to restricted, so only the role and the record decide. */
const holding = (role: "se_lead" | "executive"): UserAccess => ({
  hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted", "retail-facing": "restricted" },
  holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
});

interface Store { interactions?: boolean; personType?: "external" | "internal"; roleSide?: "client" | "stakeholder" }

/** The reads the checks make, answered from a few rows. */
function readerOf(user: UserAccess, { interactions = true, personType = "external", roleSide = "stakeholder" }: Store = {}): RegisterReader {
  return {
    user: async () => user,
    request: { settings: undefined },
    readOne: async (table: string, id: string) => {
      if (table === "interaction") return { ok: true, value: interactions && id === INTERACTION ? { id, status: "confirmed" } : undefined };
      return { ok: true, value: table === "person" && id === PERSON ? { id, personType } : undefined };
    },
    listAll: async () => ({ ok: true, value: { rows: [{ id: ROLE, name: "Policy setter", side: roleSide, active: true }], complete: true } }),
  } as unknown as RegisterReader;
}

const services = { groupsOfNamedUser: () => undefined } as never;
/** The ids of every row of one new commitment, named from the commitment's fixed id, as phase 2 names them. */
const idOf = (part: string): string => `${COMMITMENT}:${part}`;
const asked = (body: Record<string, unknown>) => ({ operation: "finishCaptureFollowUps", body, idOf: (part: string) => (part === "commitment" ? COMMITMENT : idOf(part)), now: NOW });

const body = (changes: Record<string, unknown> = {}) => ({
  title: "Send the signed connection offer", madeBy: "stakeholder", owner: ME, dueDate: "2026-12-18", status: "open",
  scope: "network", sensitivity: "general", sourceInteraction: INTERACTION, people: [{ person: PERSON, role: ROLE }], ...changes,
});

describe("T050 CR-F020-05 checkAndBuildNewCommitment", () => {
  it("fr_021 is exported", () => {
    expect(typeof checkAndBuildNewCommitment).toBe("function");
  });

  it("fr_021 a good body gives the commitment, a link for each person and the three first history rows, under the ids the caller chose", async () => {
    const built = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead")), asked(body()));
    if (!("writes" in built)) throw new Error(`Refused: ${JSON.stringify(built)}`);
    expect(built.id, "the fixed id").toBe(COMMITMENT);
    const [first, ...rest] = built.writes;
    expect(first).toMatchObject({
      action: "create", table: "commitment", id: COMMITMENT,
      fields: {
        title: "Send the signed connection offer", madeBy: "stakeholder", responsiblePerson: ME, dueDate: "2026-12-18", status: "open",
        scope: "network", sensitivity: "general", sourceInteraction: INTERACTION, dueDateSetOn: canberraDateOf(NOW),
      },
    });
    const links = rest.filter((write) => write.action === "create" && write.table === "link");
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ id: idOf(`link ${PERSON} ${ROLE}`), fields: { person: PERSON, artefact: `commitment:${COMMITMENT}`, role: ROLE } });
    const history = rest.filter((write) => write.action === "create" && write.table === "commitment-history");
    expect(history.map((write) => (write as unknown as { fields: { field: string } }).fields.field).sort()).toEqual(["due-date", "owner", "status"]);
  });

  it("fr_021 the same body and the same ids always give the same writes (a retry makes nothing new)", async () => {
    const first = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead")), asked(body()));
    const again = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead")), asked(body()));
    expect(again).toEqual(first);
  });

  it("fr_021 a title with only spaces is refused, naming title", async () => {
    const refused = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead")), asked(body({ title: "   " })));
    expect(refused).toMatchObject({ kind: "problem", problem: { kind: "bad_request", field: "title" } });
  });

  it("fr_021 a made-by outside the two kinds is refused, naming madeBy", async () => {
    const refused = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead")), asked(body({ madeBy: "everyone" })));
    expect(refused).toMatchObject({ kind: "problem", problem: { kind: "bad_request", field: "madeBy" } });
  });

  it("fr_021 the create decision: a user who may not create commitments is refused 403 and nothing is built", async () => {
    const refused = await checkAndBuildNewCommitment(services, readerOf(holding("executive")), asked(body()));
    expect(refused).toMatchObject({ kind: "problem", problem: { kind: "not_allowed" } });
  });

  it("fr_021 the owner rule: an owner who may not own it is `owner_cannot_own`", async () => {
    // The services know no groups for the colleague, so the colleague has no access and cannot own.
    const refused = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead")), asked(body({ owner: COLLEAGUE })));
    expect(refused).toMatchObject({ kind: "problem", problem: { kind: "bad_request", field: "owner" } });
  });

  it("fr_021 a source interaction the user may not open is `source_not_openable`", async () => {
    const refused = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead"), { interactions: false }), asked(body()));
    expect(refused).toMatchObject({ kind: "problem", problem: { kind: "bad_request", field: "sourceInteraction" } });
  });

  it("fr_021 a person whose role is on the wrong side is refused, naming people", async () => {
    const refused = await checkAndBuildNewCommitment(services, readerOf(holding("se_lead"), { roleSide: "client" }), asked(body()));
    expect(refused).toMatchObject({ kind: "problem", problem: { kind: "bad_request", field: "people" } });
  });
});
