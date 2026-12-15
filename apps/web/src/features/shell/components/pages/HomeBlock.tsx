// One block of Home in the list-view look the owner chose on 16 Dec 2026: a header band with a solid icon tile, the
// area's word over the block's title and a line with how many entries it holds; on the right any link to the full list
// and a small arrow. A block shows its first two entries. The arrow is there only when it holds more, and opens the rest
// and closes them again. The block draws no entry itself: `children` is told how many to show.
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
  /** A link to the full list, on the right of the header. */
  seeAll?: { href: string; words: string };
  testId?: string;
  /** Draws the body, given how many entries to show. */
  children: (shown: number) => ReactNode;
}

function countWords(count: number): string {
  return count === 1 ? "1 item" : `${count} items`;
}

export function HomeBlock({ title, area, icon, entryCount, seeAll, testId, children }: HomeBlockProps) {
  const headingId = useId();
  const bodyId = useId();
  const [open, setOpen] = useState(false);
  const count = entryCount ?? 0;
  const hasMore = count > FIRST_SHOWN;
  const shown = open ? count : Math.min(count, FIRST_SHOWN);
  return (
    <section className="theme-card home-block" data-testid={testId} aria-labelledby={headingId}>
      <div className="home-block-header">
        <span className="home-block-tile" aria-hidden="true"><Icon name={icon} /></span>
        <div className="home-block-heading">
          <p className="home-block-area">{area}</p>
          <h2 id={headingId} className="home-block-title">{title}</h2>
        </div>
        {/* The count sits in the middle of the band, between the title and the links, so the band stays two lines high. */}
        <p className="home-block-meta">{count > 0 && <>{countWords(count)}{hasMore && !open && ` · Showing ${FIRST_SHOWN}`}</>}</p>
        <div className="home-block-actions">
          {seeAll !== undefined && count > 0 && <InAppLink path={seeAll.href}>{seeAll.words}</InAppLink>}
          {hasMore && (
            <button
              type="button"
              className="home-block-toggle"
              aria-expanded={open}
              aria-controls={bodyId}
              aria-label={open ? `Show fewer in ${title}` : `Show all ${count} in ${title}`}
              onClick={() => setOpen(!open)}
            >
              <Icon name="expand" />
            </button>
          )}
        </div>
      </div>
      <div id={bodyId} className="home-block-body">{children(shown)}</div>
    </section>
  );
}
