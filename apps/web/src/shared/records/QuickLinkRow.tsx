// The quick-link row of a record page (F-050 FR-055, UI-23): up to four links to the views other features add for a record.
// A link is drawn only when the feature that owns it has registered its page in `feature-pages.ts` and the role allows its
// item. Nothing is drawn as disabled: a link to a page that is not there would point at something the user cannot reach.
import { InAppLink } from "../components/InAppLink";
import { featurePageOf } from "../shell/feature-pages";
import "./records.css";

/**
 * The four links, in the order the row shows them. `itemKey` is the shell item the owning feature registers its page under;
 * the link opens that item's view for one record, at `/<itemKey>/for/<record id>`.
 */
export const QUICK_LINKS = [
  { label: "Next steps", itemKey: "next-steps", feature: "F-021" },
  { label: "Brief me", itemKey: "briefings", feature: "F-030" },
  { label: "Feed", itemKey: "feed", feature: "F-035" },
  { label: "Documents", itemKey: "documents", feature: "F-024" },
] as const;

interface QuickLinkRowProps {
  recordId: string;
  /** Whether the user's roles allow an item (the shell's rule). Without it every registered item is allowed. */
  isAllowed?: (itemKey: string) => boolean;
  /** The style guide's own answer to "has this feature registered its page?", so it can show each build state. */
  isRegistered?: (itemKey: string) => boolean;
  /**
   * F-021 (CR-F021-09): a page that has the record's Commitments tab gives the way to open it, and "Next steps" is then drawn
   * and opens that tab, with no page of its own to register. Left out, "Next steps" follows the registered-page rule above.
   */
  onNextSteps?: () => void;
}

const NEXT_STEPS = "next-steps";

export function QuickLinkRow({ recordId, isAllowed = () => true, isRegistered = (itemKey) => featurePageOf(itemKey) !== undefined, onNextSteps }: QuickLinkRowProps) {
  const shown = QUICK_LINKS.filter((link) => (link.itemKey === NEXT_STEPS && onNextSteps !== undefined) || (isRegistered(link.itemKey) && isAllowed(link.itemKey)));
  if (shown.length === 0) return null;
  return (
    <nav aria-label="Quick links" className="quick-link-row" data-testid="quick-link-row">
      {shown.map((link) => (link.itemKey === NEXT_STEPS && onNextSteps !== undefined
        ? <button key={link.itemKey} type="button" className="quick-link-button" onClick={onNextSteps}>{link.label}</button>
        : <InAppLink key={link.itemKey} path={`/${link.itemKey}/for/${encodeURIComponent(recordId)}`}>{link.label}</InAppLink>))}
    </nav>
  );
}
