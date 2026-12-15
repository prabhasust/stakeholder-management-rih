// F-025 T079 (FR-015, FR-016; F-051 FR-041, FR-055; CR-F025-04): the Home row "Needs your attention". It shows what the
// needs-attention door gave, in the door's order (owned first), each item with its reason words and a link to the stakeholder.
// The registry keeps at most two reason words of 1 to 60 characters, and 5 items. The browser checks against the answer
// key are in tests/e2e/relationship-needs-attention.spec.ts; the access-log count is tests/system/relationship-home-log.test.ts.
import { describe, expect, it, vi } from "vitest";
import { homeCardsOf, loadHomeRow, type HomeItemRow } from "../../apps/web/src/shared/records/home-card-registry";
import type { TrustFacts } from "../../apps/web/src/shared/records/records-client";
import { reasonWordsOf } from "../../apps/web/src/features/relationships/attention-words";
import { loadNeedsAttentionItems, NEEDS_ATTENTION_CARD_ID, registerNeedsAttentionCard } from "../../apps/web/src/features/relationships/needs-attention-row";
import type { NeedsAttentionPage, RelationshipClient } from "../../apps/web/src/features/relationships/relationship-client";

const person = (id: string, name: string) => ({ kind: "person", id, name, sensitivity: "general" }) as const;
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

function clientGiving(page: NeedsAttentionPage): { client: RelationshipClient; listNeedsAttention: ReturnType<typeof vi.fn> } {
  const listNeedsAttention = vi.fn().mockResolvedValue(page);
  return { client: { listNeedsAttention } as unknown as RelationshipClient, listNeedsAttention };
}
const page = (items: NeedsAttentionPage["items"], settingsReady = true): NeedsAttentionPage => ({ settingsReady, items, pageSize: 5, total: items.length, complete: true });

describe("TS-23 reason words", () => {
  it("fr_016 names a status reason with the status word and a no-contact reason with its days", () => {
    expect(reasonWordsOf({ kind: "status", relationshipStatus: "at-risk" })).toBe("Relationship status At risk");
    expect(reasonWordsOf({ kind: "status", relationshipStatus: "cooling" })).toBe("Relationship status Cooling");
    expect(reasonWordsOf({ kind: "no-contact", days: 74 })).toBe("No interaction for 74 days");
    expect(reasonWordsOf({ kind: "no-contact", days: 1 })).toBe("No interaction for 1 day");
  });
});

describe("TS-23 the Home row's items", () => {
  it("fr_016 asks for 5 and gives each item its reason words, a link to the stakeholder's page and trust facts", async () => {
    const { client, listNeedsAttention } = clientGiving(page([
      { stakeholder: person(A, "Test Person A"), owned: true, reasons: [{ kind: "status", relationshipStatus: "at-risk" }, { kind: "no-contact", days: 74 }] },
      { stakeholder: { kind: "organisation", id: B, name: "Test Org B", sensitivity: "sensitive" }, owned: false, reasons: [{ kind: "no-contact", days: 61 }] },
    ]));
    const items = await loadNeedsAttentionItems(client);
    expect(listNeedsAttention).toHaveBeenCalledWith({ pageSize: 5 });
    expect(items.map((item) => item.title)).toEqual(["Test Person A", "Test Org B"]);
    expect(items.map((item) => item.href)).toEqual([`/stakeholders/people/${A}`, `/stakeholders/organisations/${B}`]);
    // Home shows each reason short, with its icon; the full words stay for hover and screen readers (owner, 15 Dec 2026).
    expect(items[0].reasonWords).toEqual([
      { words: "Relationship status At risk", short: "At risk", icon: "risk" },
      { words: "No interaction for 74 days", short: "74 days", icon: "calendar" },
    ]);
    expect(items[1].reasonWords).toEqual([{ words: "No interaction for 61 days", short: "61 days", icon: "calendar" }]);
    expect(items[1].sensitivity).toBe("sensitive");
    // An item without trust facts is not drawn (F-051), so every item carries them.
    expect(items.every((item) => item.trust !== undefined)).toBe(true);
  });

  it("fr_016 keeps the door's order, owned first", async () => {
    const { client } = clientGiving(page([
      { stakeholder: person(A, "Owned One"), owned: true, reasons: [{ kind: "no-contact", days: 70 }] },
      { stakeholder: person(B, "Owned Two"), owned: true, reasons: [{ kind: "no-contact", days: 65 }] },
      { stakeholder: person(C, "Not Owned"), owned: false, reasons: [{ kind: "status", relationshipStatus: "at-risk" }] },
    ]));
    expect((await loadNeedsAttentionItems(client)).map((item) => item.title)).toEqual(["Owned One", "Owned Two", "Not Owned"]);
  });

  it("fr_015 a setting that is missing gives no items, so Home shows its empty state and no number", async () => {
    const { client } = clientGiving(page([], false));
    expect(await loadNeedsAttentionItems(client)).toEqual([]);
  });
});

describe("CR-F025-04 the registry's reason words", () => {
  const trust: TrustFacts = { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
  const item = (reasonWords?: readonly string[]) => ({ title: "Test Person A", href: `/stakeholders/people/${A}`, trust, reasonWords });

  it("fr_016 keeps at most two entries of 1 to 60 characters and drops the rest", async () => {
    const result = await loadHomeRow([{ load: async () => [item(["One", "", "x".repeat(61), "Two", "Three"])] }]);
    expect(result.items[0].reasonWords).toEqual(["One", "Two"]);
  });

  it("fr_016 an item left with no reason words has none", async () => {
    const result = await loadHomeRow([{ load: async () => [item([""])] }]);
    expect(result.items[0].reasonWords).toBeUndefined();
  });

  it("fr_016 an item with no reason words is unchanged", async () => {
    const result = await loadHomeRow([{ load: async () => [item()] }]);
    expect(result.items[0].reasonWords).toBeUndefined();
  });

  it("fr_015 the registration is on the needs-attention row, with 'See all' to the full list", () => {
    const { client } = clientGiving(page([]));
    const remove = registerNeedsAttentionCard(client);
    try {
      const card = homeCardsOf<HomeItemRow>("needs-attention").find((entry) => entry.id === NEEDS_ATTENTION_CARD_ID);
      expect(card?.seeAll).toEqual({ href: "/priority-map/needs-attention", words: "See all" });
    } finally {
      remove();
    }
    expect(homeCardsOf<HomeItemRow>("needs-attention").some((entry) => entry.id === NEEDS_ATTENTION_CARD_ID)).toBe(false);
  });
});
