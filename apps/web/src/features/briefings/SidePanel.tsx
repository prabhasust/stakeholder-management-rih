// F-030 T033 (FR-013, FR-031; contracts/briefing-page-ui.md section 3 "Side panel"): the Evidence review and the Source preview.
// Evidence review counts the "From records" statements and the AI statements to confirm; each count is a button that moves focus to the
// first such line. The place for the message-guard comparison (FS-R2-21, Release 2) is an empty region kept for it (FR-013); no guard is
// built. Source preview shows each source of the selected line, with Open source only where the record has a page.
import { Card } from "../../shared/theme-components/Card";
import { CitationLink } from "../../shared/theme-components/CitationLink";
import type { BriefingCitation, BriefingPack } from "./api/briefing-client";

/** Moves focus to the first line of a kind, so the person lands on the words, not the heading. */
function focusFirstLine(kind: "from-records" | "ai"): void {
  const line = document.querySelector<HTMLElement>(`[data-testid="briefing-document"] [data-kind="${kind}"], [data-testid="briefing-document"] [data-state]`);
  const target = kind === "ai" ? document.querySelector<HTMLElement>('[data-testid="briefing-document"] [data-state]') : document.querySelector<HTMLElement>('[data-testid="briefing-document"] [data-kind="from-records"]');
  const found = target ?? line;
  if (found === null) return;
  found.tabIndex = -1;
  found.focus();
}

export function SidePanel({ pack, selected }: { pack: BriefingPack; selected: BriefingCitation | undefined }) {
  const records = pack.counts.fromRecords;
  const ai = pack.counts.aiToConfirm;
  return (
    <aside aria-label="Evidence" className="page-stack" data-testid="briefing-side-panel">
      <Card title="Evidence review">
        <ul className="line-list">
          <li><button type="button" className="briefing-count" onClick={() => focusFirstLine("from-records")} disabled={records === 0}>{records} statements from records</button></li>
          <li><button type="button" className="briefing-count" onClick={() => focusFirstLine("ai")} disabled={ai === 0}>{ai} AI statements to confirm</button></li>
        </ul>
        {/* Kept empty for the message-guard comparison of Release 2 (FS-R2-21); nothing is built here. */}
        <div className="briefing-guard-place" aria-hidden="true" />
      </Card>
      <Card title="Source preview">
        {selected === undefined
          ? <p className="briefing-muted">Choose a number in the briefing to see its source.</p>
          : <CitationLink citation={selected} showSource />}
      </Card>
    </aside>
  );
}
