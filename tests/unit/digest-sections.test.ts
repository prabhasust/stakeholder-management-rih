// F-031 T075 (TS-24; FR-017): the digest's rules on rows made here, for the cases a started system cannot make (the store refuses a null
// confirmedOn). Synthetic ids only.
import { describe, expect, it } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import { digestSectionsOf, type DigestInput } from "../../services/bff/src/digest/digest-sections";
import { digestMomentOf } from "../../services/bff/src/digest/digest-window";

const USER = "0e5a1000-0000-5000-8000-000000000001";
const PERSON = "5eed0002-0000-4000-8000-000000009001";
const INTERACTION = "5eed0003-0000-4000-8000-000000009001";
// A Tuesday noon in Canberra; the digest is Monday 07:00 of the day before, window from the Monday before that.
const NOW = new Date("2026-12-01T01:00:00.000Z");
const moment = digestMomentOf(NOW, { day: "monday", time: "07:00" });

const user = { hubUserId: USER, roles: ["engager"], scopes: ["network"] } as unknown as UserAccess;
const person = { id: PERSON, version: "1", scope: "network", sensitivity: "general", state: "active", steward: USER, fullName: "Synthetic Person", modifiedOn: "2000-01-01T00:00:00.000Z" };
const inside = new Date(moment.windowStart.getTime() + 3_600_000).toISOString();

const input = (interaction: Record<string, unknown>): DigestInput => ({
  moment, user, people: [person], organisations: [], positions: [], ownedIds: new Set(),
  interactions: [{ id: INTERACTION, version: "1", scope: "network", sensitivity: "general", subject: "Synthetic meeting", status: "confirmed", ...interaction }],
  linksOf: new Map([[INTERACTION, [{ id: "link-1", version: "1", person: PERSON, artefact: INTERACTION, role: "role-1" }]]]), roles: new Map(),
});

describe("TS-24 a confirmed interaction is new by its confirmedOn alone (FR-017)", () => {
  it("fr_017 one confirmed inside the window is a confirmed item dated by confirmedOn", () => {
    const { whatChanged } = digestSectionsOf(input({ confirmedOn: inside }));
    expect(whatChanged.map((item) => [item.kind, item.date, item.record.id])).toEqual([["confirmed", inside, INTERACTION]]);
  });

  it("fr_017 one with no confirmedOn is never new, however recently it occurred or changed", () => {
    const { whatChanged } = digestSectionsOf(input({ occurredAt: inside, modifiedOn: inside }));
    expect(whatChanged).toEqual([]);
  });

  it("fr_017 one confirmed before the window is not new, though it occurred inside it", () => {
    const { whatChanged } = digestSectionsOf(input({ confirmedOn: "2000-01-01T00:00:00.000Z", occurredAt: inside }));
    expect(whatChanged).toEqual([]);
  });
});
