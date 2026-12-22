// F-035 DEC-F035-COORD-04 (owner decision 11 Dec 2026, option A; FR-003, FR-004, FR-010, FS-SOC-05; design-system.md 12.5 item 1): a
// new confirmed interaction on a person or organisation the user follows or owns, shown as an interaction card (the post card). It is built only from the
// fields the feed item already carries: the author, the interaction's type name, title and link, the time of the change, and the
// record it is on. The item carries no summary, notes, stakeholder views or sentiment, and this card reads none, so none can show.
// Participants with their roles, and one card per interaction, need a change to the feed item (CR-F035-07, not in this feature).
import type { ReactNode } from "react";
import { Avatar } from "../components/Avatar";
import { Icon } from "../components/Icon";
import { InAppLink } from "../components/InAppLink";
import { SensitivityBadge, type SensitivityLevel } from "../components/SensitivityBadge";
import { CompactTrustLine } from "../components/ShortFacts";
import { formatDate } from "../format/date-time";
import { displayOfKind } from "../timeline/entry-kind-display";
import type { FeedItem } from "./feed-item";
import { RelativeTime } from "./RelativeTime";
import "./feed.css";

/** The interaction an item names, when the item is a new confirmed interaction on a person or organisation. */
type RelatedInteraction = NonNullable<FeedItem["details"]["related"]>;

/** Whether the item shows as an interaction card (the post card): a confirmed interaction linked to a person or an organisation (FR-003). */
export function isInteractionItem(item: FeedItem): boolean {
  const isOnStakeholder = item.record.kind === "person" || item.record.kind === "organisation";
  return item.change === "interaction-confirmed" && isOnStakeholder && item.details.related?.kind === "interaction";
}

/**
 * The icon of the interaction's type, from the timeline's icon map (F-016), so a meeting looks the same on both.
 * The item carries the type's name, not its code; the hub's six default types have codes equal to the first word of their names
 * ("Informal talk" is `informal`). Any other type gets the timeline's icon for an interaction.
 */
function typeIconOf(typeName: string | null | undefined) {
  const display = displayOfKind("interaction");
  if (typeName === null || typeName === undefined) return display.icon;
  return display.iconOfType(typeName.split(" ")[0].toLowerCase());
}

const KIND_WORDS: Record<string, string> = { person: "a person", organisation: "an organisation" };

/** Why the record is in the user's feed, in words: "you follow", "you own" or both. Nothing when neither applies. */
function reasonWords(reasons: FeedItem["reasons"]): string | undefined {
  const follows = reasons.includes("followed");
  const owns = reasons.includes("owned");
  if (follows && owns) return "you follow and own";
  if (follows) return "you follow";
  if (owns) return "you own";
  return undefined;
}

/** "On Pat Example, a person you follow", with the record's name as the link to its page. */
function RecordItIsOn({ item }: { item: FeedItem }) {
  const reason = reasonWords(item.reasons);
  const kindWords = KIND_WORDS[item.record.kind];
  return (
    <p className="feed-interaction-record" data-testid="feed-interaction-record">
      On <InAppLink path={item.record.path}>{item.record.name}</InAppLink>
      {reason === undefined ? null : `, ${kindWords} ${reason}`}
    </p>
  );
}

interface FeedInteractionCardProps {
  item: FeedItem;
  /** The words that name the author ("You", or the name as it was at the change). */
  actor: string;
  /** The UI-04 sentence of the item, kept as the card's accessible name, so a screen reader hears the same as on other cards. */
  sentence: string;
  now: string;
  actions?: ReactNode;
  notedBy?: ReactNode;
}

export function FeedInteractionCard({ item, actor, sentence, now, actions, notedBy }: FeedInteractionCardProps) {
  const interaction = item.details.related as RelatedInteraction;
  const typeName = interaction.typeName ?? "Interaction";
  return (
    <article className="feed-card feed-interaction" data-variant="interaction" data-testid="feed-card" aria-label={`${actor}: ${sentence}`}>
      <header className="feed-interaction-header">
        <span className="feed-card-actor" data-testid="feed-actor">
          {item.actor.kind === "you" ? null : <Avatar name={actor} besideName />}
          <span className="feed-actor-name">{actor}</span>
        </span>
        <span className="feed-interaction-when">
          <span className="feed-interaction-node" data-testid="feed-interaction-type"><Icon name={typeIconOf(interaction.typeName)} /></span>
          <RelativeTime instant={item.occurredOn} now={now} />
        </span>
      </header>
      <p className="feed-interaction-title"><InAppLink path={interaction.path}>{interaction.name}</InAppLink></p>
      {/* The item holds the time of the change only, so that is the date shown; the interaction's own date needs CR-F035-07. */}
      <p className="feed-interaction-facts" data-testid="feed-interaction-facts">{`${typeName} · ${formatDate(item.occurredOn)}`}</p>
      <RecordItIsOn item={item} />
      <p className="feed-meta chips-in-gap"><SensitivityBadge level={item.sensitivity as SensitivityLevel} /></p>
      <div className="feed-trust"><CompactTrustLine sensitivity={item.sensitivity} trust={item.trust} /></div>
      {actions !== undefined && <div className="feed-actions toggle-actions" data-testid="feed-actions">{actions}</div>}
      {notedBy}
    </article>
  );
}
