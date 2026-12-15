// One block of Home in the list-view look the owner chose on 15 Dec 2026: a header band with a solid icon tile, the
// area word and the count over the block title, and a small arrow on the right; at the foot, any link to the full
// list. A block shows its first two entries. The arrow is there only when it holds more, and opens the rest and closes
// them again. The block draws no entry itself: `children` is told how many to show.
import { useId, useState, type ReactNode } from "react";
import { Icon } from "../../../../shared/components/Icon";
import type { IconName } from "../../../../shared/components/icon-name";
import { InAppLink } from "../../../../shared/components/InAppLink";

/** How many entries a block shows before the user opens it. */
export const FIRST_SHOWN = 2;

interface HomeBlockProps {
  title: string;
  /** The small word above the title that says what area the block belongs to, for example "Interactions". */
  area: string;
  icon: IconName;
  /** How many entries the block holds. Without a number (still loading, or not a list) there is no count line and no arrow. */
  entryCount?: number;
  /**
   * How many there are in all, when the block holds only the first few of them (the capture inbox). `atLeast` when
   * there are more than `count`. Without it the block holds them all.
   */
  total?: { count: number; atLeast: boolean };
  /** A link to the full list, on the right of the header. */
  seeAll?: { href: string; words: string };
  testId?: string;
  /**
   * The sentence of a block that has nothing to show. The block is then one slim line: its tile, title and this
   * sentence, with no body (owner, 15 Dec 2026), and Home moves it to the end of the grid.
   */
  emptyText?: string;
  /** "wide" spans two of Home's three columns, for the trend chart. */
  size?: "wide";
  /** Draws the body, given how many entries to show. */
  children: (shown: number) => ReactNode;
}

function countWords(count: number, atLeast = false): string {
  const number = `${count}${atLeast ? "+" : ""}`;
  return count === 1 && !atLeast ? "1 item" : `${number} items`;
}

export function HomeBlock({ title, area, icon, entryCount, total, seeAll, testId, emptyText, size, children }: HomeBlockProps) {
  const headingId = useId();
  const bodyId = useId();
  const [open, setOpen] = useState(false);
  const count = entryCount ?? 0;
  const hasMore = count > FIRST_SHOWN;
  const shown = open ? count : Math.min(count, FIRST_SHOWN);
  const allCount = total?.count ?? count;
  // "5 items · Showing 2", or for a block holding the first few of many, "19 items · Showing 5" once opened.
  const meta = count === 0 ? "" : `${countWords(allCount, total?.atLeast)}${shown < allCount || total?.atLeast ? ` · Showing ${shown}` : ""}`;
  const openWords = total === undefined ? `Show all ${count} in ${title}` : `Show ${count} in ${title}`;
  if (emptyText !== undefined) {
    return (
      <section className="theme-card home-block home-block-empty" data-testid={testId} aria-labelledby={headingId}>
        <span className="home-block-tile" aria-hidden="true"><Icon name={icon} /></span>
        {/* The area word stays for a screen reader; on screen the line is the title and the sentence. */}
        <p className="visually-hidden">{area}</p>
        <h2 id={headingId} className="home-block-title">{title}</h2>
        <p className="home-block-empty-text">{emptyText}</p>
      </section>
    );
  }
  return (
    <section className={`theme-card home-block${size === "wide" ? " home-block-wide" : ""}`} data-testid={testId} aria-labelledby={headingId}>
      <div className="home-block-header">
        <span className="home-block-tile" aria-hidden="true"><Icon name={icon} /></span>
        <div className="home-block-heading">
          <p className="home-block-area">{area}</p>
          <h2 id={headingId} className="home-block-title">{title}</h2>
        </div>
        {/* The count sits in the middle of the band, between the title and the links, so the band stays two lines high. */}
        <p className="home-block-meta">{meta}</p>
        <div className="home-block-actions">
          {hasMore && (
            <button
              type="button"
              className="home-block-toggle"
              aria-expanded={open}
              aria-controls={bodyId}
              aria-label={open ? `Show fewer in ${title}` : openWords}
              onClick={() => setOpen(!open)}
            >
              <Icon name="expand" />
            </button>
          )}
        </div>
      </div>
      <div id={bodyId} className="home-block-body">{children(shown)}</div>
      {/* The way to the full list sits at the foot of the block, so the band keeps room for the count. */}
      {seeAll !== undefined && count > 0 && <p className="home-block-footer"><InAppLink path={seeAll.href}>{seeAll.words}</InAppLink></p>}
    </section>
  );
}
