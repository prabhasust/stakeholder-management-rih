// F-025 T083 (FR-015, FR-016, FR-020, FR-024; contracts/relationship-screens-ui.md UI-02, UI-05): the needs-attention list. Each
// row has the name with its type, the reasons in words ("Relationship status At risk", "No interaction for 74 days") and a
// "You own this" marker; the backend puts owned stakeholders first and this screen keeps its order. A caller without the
// profile is given no-contact reasons only; the screen shows what it is given. Empty is M-11; a missing setting is M-12.
import { useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { StakeholderName } from "./PriorityList";
import { RelationshipSettingsMissing } from "./RelationshipMasked";
import { RelationshipControls } from "./RelationshipTabs";
import { reasonWordsOf, type AttentionItem } from "./attention-words";
import type { NeedsAttentionPage as NeedsAttentionRead } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";
import { useRelationshipClient } from "./relationship-session";
import "./relationships.css";

const PAGE_SIZE = 50;

/** The pages read so far, put together. */
export interface NeedsAttentionView {
  settingsReady: boolean;
  items: readonly AttentionItem[];
  total?: number;
  hasMore: boolean;
}

export function NeedsAttentionList({ view, onShowMore }: { view: NeedsAttentionView; onShowMore?: () => void }) {
  if (!view.settingsReady) return <RelationshipSettingsMissing />;
  return (
    <section aria-labelledby="needs-attention-heading" data-testid="needs-attention" className="compact-buttons">
      <h2 id="needs-attention-heading">Needs attention ({view.total ?? view.items.length})</h2>
      {view.items.length === 0 ? <p>{RELATIONSHIP_WORDS.M11}</p> : (
        <ul className="relationship-rows">
          {view.items.map((item) => (
            <li key={`${item.stakeholder.kind}-${item.stakeholder.id}`} className="relationship-row" data-testid="needs-attention-row">
              <StakeholderName stakeholder={item.stakeholder} />
              <ul className="relationship-aside" aria-label="Reasons">
                {item.reasons.map((reason) => <li key={reasonWordsOf(reason)}>{reasonWordsOf(reason)}</li>)}
              </ul>
              {item.owned && <span className="relationship-owned">You own this</span>}
            </li>
          ))}
        </ul>
      )}
      {view.hasMore && onShowMore !== undefined && <SecondaryButton label="Show more" onClick={onShowMore} />}
    </section>
  );
}

export function NeedsAttentionPage() {
  const client = useRelationshipClient();
  const [more, setMore] = useState<NeedsAttentionRead[]>([]);
  const first = useRegisterRead("needs-attention", () => client.listNeedsAttention({ pageSize: PAGE_SIZE }));

  const [moreProblem, setMoreProblem] = useState<ProblemKind | undefined>(undefined);

  async function showMore(cursor: string) {
    setMoreProblem(undefined);
    try {
      const next = await client.listNeedsAttention({ pageSize: PAGE_SIZE, cursor });
      setMore((pages) => [...pages, next]);
    } catch (problem) {
      setMoreProblem(problem instanceof RecordsProblem ? problem.kind : "unavailable");
    }
  }

  return (
    <Page description="Stakeholders whose relationship status or lack of contact needs a look.">
      <RelationshipControls current="needs-attention" />
      <ReadStateView state={first.state} tryAgain={first.tryAgain}>
        {(head) => {
          const pages = [head, ...more];
          const last = pages[pages.length - 1];
          return (
            <>
              <NeedsAttentionList
                view={{ settingsReady: head.settingsReady, items: pages.flatMap((page) => page.items), total: head.total, hasMore: last.nextCursor !== undefined }}
                onShowMore={last.nextCursor === undefined ? undefined : () => { void showMore(last.nextCursor as string); }}
              />
              {moreProblem !== undefined && <ErrorState message={problemMessage(moreProblem, "read").lines.join(" ")} />}
            </>
          );
        }}
      </ReadStateView>
    </Page>
  );
}
