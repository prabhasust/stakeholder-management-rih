// F-020 T041 (TS T-CNF-02 unit part; FR-013, FR-022, FS 5.2 `srih_link` role source; CR-F020-04): how the interaction's writes
// get each link's role source and the interaction's sentiment.
//   - F-016's own door passes nothing extra, so every link it writes is `user`
//   - capture's confirm may pass a decision for each link: only those it names are `ai-confirmed`, the rest stay `user`
//   - the sentiment is written to the interaction row only when capture passes one
// Synthetic ids only. Written before the code (T044): it fails until `confirmedInteractionWrites` takes the decision.
import { describe, expect, it } from "vitest";
import { confirmedInteractionWrites, newInteractionWrites } from "../../services/bff/src/interactions/confirmed-write";
import type { InteractionInput } from "../../services/bff/src/interactions/interaction-write-input";

const OFFICIAL = "5eed0002-0000-4000-8000-000000003001";
const OTHER = "5eed0002-0000-4000-8000-000000003002";
const ROLE_A = "5eed000b-0000-4000-8000-000000000002";
const ROLE_B = "5eed000b-0000-4000-8000-000000000003";
const OWNER = "0e5a1000-0000-5000-8000-000000000001";

const input: InteractionInput = {
  interactionType: "meeting", occurredAt: "2026-12-01T09:00:00.000Z", subject: "Synthetic subject", texts: {},
  people: [{ person: OFFICIAL, role: ROLE_A }, { person: OFFICIAL, role: ROLE_B }, { person: OTHER, role: ROLE_A }],
  topics: [], scope: "network", sensitivity: "general",
};
const idOf = (part: string): string => `id:${part}`;
const NOW = new Date("2026-12-01T10:00:00.000Z");

const links = (writes: ReturnType<typeof newInteractionWrites>) =>
  writes.flatMap((write) => (write.action === "create" && write.table === "link" ? [write.fields] : []));
const interactionRow = (writes: ReturnType<typeof newInteractionWrites>) =>
  writes.flatMap((write) => (write.action === "create" && write.table === "interaction" ? [write.fields] : []))[0];

describe("CR-F020-04 the role source of each link", () => {
  it("fr_013 F-016's own door sends nothing extra: every link is `user`", () => {
    const writes = newInteractionWrites(input, OWNER, { status: "draft" }, idOf);
    expect(links(writes).map((link) => link.roleSource)).toEqual(["user", "user", "user"]);
  });

  it("fr_013 a confirm that passes no decision writes `user` for every link, and no sentiment", () => {
    const writes = confirmedInteractionWrites(input, OWNER, { kind: "none" }, null, idOf, NOW);
    expect(links(writes).map((link) => link.roleSource)).toEqual(["user", "user", "user"]);
    expect(interactionRow(writes)).not.toHaveProperty("sentiment");
    expect(interactionRow(writes)).toMatchObject({ confirmedOn: NOW.toISOString() });
  });

  it("fr_013 capture's decision marks only the link it names `ai-confirmed`", () => {
    const writes = confirmedInteractionWrites(input, OWNER, { kind: "none" }, null, idOf, NOW, {
      roleSourceOf: (link) => (link.person === OFFICIAL && link.role === ROLE_A ? "ai-confirmed" : "user"),
    });
    expect(links(writes).map((link) => [link.person, link.role, link.roleSource])).toEqual([
      [OFFICIAL, ROLE_A, "ai-confirmed"], [OFFICIAL, ROLE_B, "user"], [OTHER, ROLE_A, "user"],
    ]);
  });

  it("fr_022 a sentiment capture passes is written to the interaction row", () => {
    const writes = confirmedInteractionWrites(input, OWNER, { kind: "none" }, null, idOf, NOW, { roleSourceOf: () => "user", sentiment: "negative" });
    expect(interactionRow(writes)).toMatchObject({ status: "confirmed", sentiment: "negative" });
  });

  it("fr_022 a decision with no sentiment writes none", () => {
    const writes = confirmedInteractionWrites(input, OWNER, { kind: "none" }, null, idOf, NOW, { roleSourceOf: () => "user" });
    expect(interactionRow(writes)).not.toHaveProperty("sentiment");
  });
});
