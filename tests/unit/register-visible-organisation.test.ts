// F-014 T015 (TS-24 module part; FR-020, FS-ACC-03, FS-ACC-04; data-model section 4): the one module that shows
// organisation references. Over the pack's hidden-organisation case (FR-030 item 3, "Economic Policy Branch" under an
// organisation the network-limited user may not open), `nearestVisible` gives the nearest organisation the user may
// open, `visibleTop` the highest, and `requestedOrganisation` reads a request's id once as the user and answers
// `found` or `unknown`, the same way for a hidden id and a missing one, with no hierarchy query on `unknown`. When the
// store's hierarchy queries are unavailable (outside simulated mode, OI-F014-01) a hidden reference gives `null`.
//
// The store stand-in answers from the records seed under F-006's rule (the rule the answer key is built with), and
// counts its calls. Nothing here is a hand-written record.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { failure } from "../../services/bff/src/access/access-request";
import {
  nearestVisible, requestedOrganisation, visibleTop, type OrganisationReader, type OrganisationRow,
} from "../../services/bff/src/register/visible-organisation";
import { keyEntries, parentOf, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";

const organisations = () => seedTable("accounts");
const rowOf = (id: string) => organisations().find((row) => row.id === id);
const asRow = (seed: SeedRow): OrganisationRow => ({ id: seed.id, name: String(seed.row.name), parentOrganisation: parentOf(seed) ?? null });

/** The store as one seeded user, over the seed: one call per read, calls counted. */
function readerFor(hubUserId: string, options: { hierarchy: "available" | "unavailable" } = { hierarchy: "available" }) {
  const calls = { readOrganisation: 0, listAbove: 0 };
  const reader: OrganisationReader = {
    async readOrganisation(id) {
      calls.readOrganisation += 1;
      const found = rowOf(id);
      return { ok: true, value: found && userMayOpen(hubUserId, found) ? asRow(found) : undefined };
    },
    async listAbove(id) {
      calls.listAbove += 1;
      if (options.hierarchy === "unavailable") return { ok: false, failure: failure("listAbove", "unavailable") };
      const above: OrganisationRow[] = [];
      for (let parent = rowOf(id) && parentOf(rowOf(id)!); parent !== undefined; parent = parentOf(rowOf(parent)!)) {
        const row = rowOf(parent)!;
        if (userMayOpen(hubUserId, row)) above.push(asRow(row));
      }
      // The store promises no order (CR-F014-01 E), so the stand-in gives the rows top first.
      return { ok: true, value: above.reverse() };
    },
  };
  return { reader, calls };
}

/** The hidden-organisation case of the key, the user who may not open the focus's parent, and the chain above it. */
function hiddenCase() {
  const entries = keyEntries().filter((entry) => entry.caseId === "REG-3-2");
  const focus = rowOf(entries[0].record!.id)!;
  const hiddenParent = rowOf(parentOf(focus)!)!;
  const limited = entries.map((entry) => entry.seededUser).find((user) => !userMayOpen(user, hiddenParent));
  if (!limited) throw new Error("REG-3-2 names no user who may not open the focus's parent.");
  // Every organisation above the focus, nearest first, and the ones the limited user may open.
  const chain: SeedRow[] = [];
  for (let parent = parentOf(focus); parent !== undefined; parent = parentOf(rowOf(parent)!)) chain.push(rowOf(parent)!);
  const visibleAbove = chain.filter((row) => userMayOpen(limited, row));
  return { focus, hiddenParent, limited, chain, visibleAbove };
}

describe("TS-24 nearestVisible (FR-020)", () => {
  it("fr_020 the pack holds the case: a visible unit under an organisation the user may not open, with a visible organisation above", () => {
    const { focus, limited, visibleAbove } = hiddenCase();
    expect(userMayOpen(limited, focus)).toBe(true);
    expect(visibleAbove.length).toBeGreaterThan(0);
  });

  it("fr_020 an organisation the user may open is its own nearest visible organisation", async () => {
    const { focus, limited } = hiddenCase();
    const { reader } = readerFor(limited);
    expect(await nearestVisible(reader, focus.id)).toEqual({ ok: true, value: { id: focus.id, name: String(focus.row.name) } });
  });

  it("fr_020 a hidden organisation is shown as the nearest organisation above it that the user may open, never itself", async () => {
    const { hiddenParent, limited, visibleAbove } = hiddenCase();
    const { reader } = readerFor(limited);
    const shown = await nearestVisible(reader, hiddenParent.id);
    expect(shown).toEqual({ ok: true, value: { id: visibleAbove[0].id, name: String(visibleAbove[0].row.name) } });
    expect(JSON.stringify(shown)).not.toContain(hiddenParent.id);
  });

  it("fr_020 with the hierarchy queries unavailable, a hidden reference gives null and reveals nothing", async () => {
    const { focus, hiddenParent, limited } = hiddenCase();
    const { reader } = readerFor(limited, { hierarchy: "unavailable" });
    expect(await nearestVisible(reader, hiddenParent.id)).toEqual({ ok: true, value: null });
    // A reference the user may open is still shown: it needs no hierarchy query.
    expect(await nearestVisible(reader, focus.id)).toEqual({ ok: true, value: { id: focus.id, name: String(focus.row.name) } });
  });
});

describe("TS-24 visibleTop (FR-008 top organisation)", () => {
  it("fr_020 the top is the highest organisation above that the user may open, past the hidden level", async () => {
    const { focus, limited, visibleAbove } = hiddenCase();
    const { reader } = readerFor(limited);
    const top = visibleAbove.at(-1)!;
    expect(await visibleTop(reader, focus.id)).toEqual({ ok: true, value: { id: top.id, name: String(top.row.name) } });
  });

  it("fr_020 an organisation with nothing visible above it is its own top", async () => {
    const { limited, visibleAbove } = hiddenCase();
    const top = visibleAbove.at(-1)!;
    const { reader } = readerFor(limited);
    expect(await visibleTop(reader, top.id)).toEqual({ ok: true, value: { id: top.id, name: String(top.row.name) } });
  });
});

describe("TS-24 requestedOrganisation (data-model section 4)", () => {
  it("fr_020 a visible id is found, with one store call and no hierarchy query", async () => {
    const { focus, limited } = hiddenCase();
    const { reader, calls } = readerFor(limited);
    expect(await requestedOrganisation(reader, focus.id)).toEqual({ ok: true, value: { kind: "found", organisation: asRow(focus) } });
    expect(calls).toEqual({ readOrganisation: 1, listAbove: 0 });
  });

  it("fs_acc_04 a hidden id and a missing id give the same answer, the same calls, and no hierarchy query", async () => {
    const { hiddenParent, limited } = hiddenCase();
    const hidden = readerFor(limited);
    const missing = readerFor(limited);
    const hiddenAnswer = await requestedOrganisation(hidden.reader, hiddenParent.id);
    const missingAnswer = await requestedOrganisation(missing.reader, randomUUID());
    expect(hiddenAnswer).toEqual({ ok: true, value: { kind: "unknown" } });
    expect(missingAnswer).toEqual(hiddenAnswer);
    expect(hidden.calls).toEqual({ readOrganisation: 1, listAbove: 0 });
    expect(missing.calls).toEqual(hidden.calls);
  });
});
