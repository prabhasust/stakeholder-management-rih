// F-025 T083 (FR-015, FR-016, FR-024; F-051 FR-041, FR-055; CR-F025-04): the Home row "Needs your attention" as items. The row
// asks the needs-attention door for 5 items, the door's order kept (owned first), and Home draws what comes back by its own
// rule: an item without trust facts is not drawn. The hook that registers it when Home is drawn is `use-needs-attention-row.tsx`.
import { registerHomeCard, type HomeCardItem } from "../../shared/records/home-card-registry";
import type { TrustFacts } from "../../shared/records/records-client";
import { reasonWordsOf } from "./attention-words";
import type { RelationshipClient } from "./relationship-client";
import { NEEDS_ATTENTION_PATH, stakeholderPathOf } from "./relationship-paths";

export const NEEDS_ATTENTION_CARD_ID = "relationships-needs-attention";
const ROW_SIZE = 5;

/**
 * ASSUMPTION: the needs-attention door sends no trust facts of its own, and Home draws an item only with them. An item here is
 * a stakeholder the hub holds, so its source is the hub and nobody has to confirm it; the phrase is F-013's own default.
 */
const TRUST_OF_A_STAKEHOLDER: TrustFacts = {
  whoCanSee: "Only people with access to these records can see this.",
  source: "hub",
  sourceLink: null,
  checked: "entered",
  unverified: false,
  aiSuggestedFields: [],
};

/** The first 5 stakeholders who need attention, as Home items. A missing setting gives none (Home shows its empty state). */
export async function loadNeedsAttentionItems(client: RelationshipClient): Promise<HomeCardItem[]> {
  const page = await client.listNeedsAttention({ pageSize: ROW_SIZE });
  if (!page.settingsReady) return [];
  return page.items.map((item) => ({
    title: item.stakeholder.name,
    href: stakeholderPathOf(item.stakeholder),
    sensitivity: item.stakeholder.sensitivity,
    reasonWords: item.reasons.map(reasonWordsOf),
    trust: TRUST_OF_A_STAKEHOLDER,
  }));
}

/** Registers the row's card for `client`. Returns the way to take it away again (used by tests). */
export function registerNeedsAttentionCard(client: RelationshipClient): () => void {
  return registerHomeCard({
    row: "needs-attention",
    id: NEEDS_ATTENTION_CARD_ID,
    load: () => loadNeedsAttentionItems(client),
    seeAll: { href: NEEDS_ATTENTION_PATH, words: "See all" },
  });
}
