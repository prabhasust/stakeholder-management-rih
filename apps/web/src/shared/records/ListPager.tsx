// The list's paging line (F-013 FR-009, FR-038): "Showing 26 to 50", **Previous** only after page 1 and **Next** only
// when the backend gave a next cursor. There is never a total: the backend gives none (F-006 Q7).
import { SecondaryButton } from "../components/SecondaryButton";

/** "Showing 26 to 50": where the shown records sit in the whole list. */
export function showingWords(page: number, pageSize: number, shownCount: number): string {
  const first = (page - 1) * pageSize + 1;
  return `Showing ${first} to ${first + shownCount - 1}`;
}

interface ListPagerProps {
  words: string;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function ListPager({ words, hasPrevious, hasNext, onPrevious, onNext }: ListPagerProps) {
  return (
    <nav aria-label="Pages" data-testid="list-pager" style={{ display: "flex", gap: "var(--space-2)", alignItems: "center", flexWrap: "wrap" }}>
      <p data-testid="list-showing" style={{ margin: 0 }}>{words}</p>
      {hasPrevious && <SecondaryButton label="Previous" onClick={onPrevious} />}
      {hasNext && <SecondaryButton label="Next" onClick={onNext} />}
    </nav>
  );
}
