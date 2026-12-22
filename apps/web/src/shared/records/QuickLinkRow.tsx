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
  /** The kind of record the row is on; Brief me opens the pack of that kind. A person page is the default. */
  recordKind?: "person" | "organisation";
  /** Whether the user's roles allow an item (the shell's rule). Without it every registered item is allowed. */
  isAllowed?: (itemKey: string) => boolean;
  /** The style guide's own answer to "has this feature registered its page?", so it can show each build state. */
  isRegistered?: (itemKey: string) => boolean;
  /**
   * F-021 (CR-F021-09): a page that has the record's Commitments tab gives the way to open it, and "Next steps" is then drawn
   * and opens that tab, with no page of its own to register. Left out, "Next steps" follows the registered-page rule above.
   */
  onNextSteps?: () => void;
  /**
   * F-024 (CR-F024-04 C): a page that has the record's Documents tab gives the way to open it, and "Documents" is then
   * drawn and opens that tab. Left out, "Documents" follows the registered-page rule above.
   */
  onDocuments?: () => void;
}

/**
 * Where a link opens. Brief me needs the kind of record as well (F-030 CR-F030-05): `/briefings/for/<kind>/<id>`; every other
 * link keeps `/<item>/for/<id>`.
 */
function pathOf(itemKey: string, recordId: string, recordKind: "person" | "organisation"): string {
  const id = encodeURIComponent(recordId);
  return itemKey === "briefings" ? `/briefings/for/${recordKind}/${id}` : `/${itemKey}/for/${id}`;
}

export function QuickLinkRow({ recordId, recordKind = "person", isAllowed = () => true, isRegistered = (itemKey) => featurePageOf(itemKey) !== undefined, onNextSteps, onDocuments }: QuickLinkRowProps) {
  // The links that open a tab of this page, rather than a page of their own.
  const opensATab: Partial<Record<string, () => void>> = { "next-steps": onNextSteps, documents: onDocuments };
  const shown = QUICK_LINKS.filter((link) => opensATab[link.itemKey] !== undefined || (isRegistered(link.itemKey) && isAllowed(link.itemKey)));
  if (shown.length === 0) return null;
  return (
    <nav aria-label="Quick links" className="quick-link-row" data-testid="quick-link-row">
      {shown.map((link) => {
        const openTab = opensATab[link.itemKey];
        return openTab !== undefined
          ? <button key={link.itemKey} type="button" className="quick-link-button" onClick={openTab}>{link.label}</button>
          : <InAppLink key={link.itemKey} path={pathOf(link.itemKey, recordId, recordKind)}>{link.label}</InAppLink>;
      })}
    </nav>
  );
}
