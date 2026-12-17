// F-035 T042 (FR-004, FR-011, FR-021, FR-028; contracts/activity-screens-ui.md UI-03): one item of the activity feed, in the order
// of UI-03: the actor, the sentence with the record as a link, the sensitivity badge, the relative time, and the trust strip. The
// actions row (Noted, Follow, Mention a colleague) and "Noted by" are given by the page as `actions` and `notedBy`, so this card
// holds no control of its own: nothing here likes, reacts, comments, replies, shares, embeds, emails, posts or exports (FR-021).
// Every name is shown as React text, never as markup. The sentence comes only from `feed-words.ts`, so it never holds the
// words of the record itself (FR-010). A new confirmed interaction is drawn as an interaction card instead
// (FeedInteractionCard.tsx, DEC-F035-COORD-04).
// Owner, 15 Dec 2026: the trust strip is Home's compact line (ShortFacts.tsx), the usual facts as icons with their words on hover
// and for a screen reader, so the level is not said twice beside the badge. The stylesheet places the time beside the name.
import type { ReactNode } from "react";
import type { components } from "../../features/activity/activity-types";
import { Avatar } from "../components/Avatar";
import { Icon } from "../components/Icon";
import { InAppLink } from "../components/InAppLink";
import { SensitivityBadge, type SensitivityLevel } from "../components/SensitivityBadge";
import { CompactTrustLine } from "../components/ShortFacts";
import { feedSentence, type FeedSentenceFacts } from "./feed-words";
import { FeedInteractionCard, isInteractionItem } from "./FeedInteractionCard";
import { RelativeTime } from "./RelativeTime";
import "./feed.css";

export type FeedItem = components["schemas"]["FeedItem"];

/** The words that name the actor: the person's name as it was at the change, "You", or "System". */
export function actorWords(actor: FeedItem["actor"]): string {
  if (actor.kind === "you") return "You";
  if (actor.kind === "system") return "System";
  return actor.ref?.displayName ?? "A colleague";
}

const lowerFirst = (text: string | undefined): string | undefined => (text === undefined ? undefined : text.charAt(0).toLowerCase() + text.slice(1));

/** What the sentence needs, taken from the item. A name the backend did not give is not shown. */
export function sentenceFactsOf(item: FeedItem): FeedSentenceFacts {
  const { details, record } = item;
  const related = details.related;
  const mention = item.mention === null ? undefined : {
    author: item.mention.author?.displayName,
    recipients: item.mention.recipients?.map((one) => one.colleague.displayName),
  };
  return {
    change: item.change, actor: actorWords(item.actor), record: record.name, recordKind: record.kind,
    person: details.person?.displayName, ownerRole: details.ownerRole,
    organisation: item.change === "moved-organisation" ? related?.name : undefined,
    // UI-04 writes the type inside a sentence ("recorded a meeting with"), while the setting holds it as a name ("Meeting").
    interactionType: lowerFirst(related?.typeName ?? undefined), subject: item.change === "interaction-confirmed" ? related?.name : undefined,
    fieldNames: details.fieldNames, newStatus: details.newStatus, newDueDate: details.newDueDate,
    stakeholder: item.change === "stakeholder-linked" ? related?.name : undefined, mention,
  };
}

/** The sentence, with the record's name as the link to its page. The name stays text if the sentence does not hold it. */
function SentenceWithLink({ item }: { item: FeedItem }) {
  const sentence = feedSentence(sentenceFactsOf(item));
  const link = item.record.name;
  const start = sentence.indexOf(`${link} (${item.record.kind})`);
  if (start < 0) return <>{sentence}</>;
  const after = sentence.slice(start + link.length);
  return <>{sentence.slice(0, start)}<InAppLink path={item.record.path}>{link}</InAppLink>{after}</>;
}

interface FeedCardProps {
  item: FeedItem;
  /** The instant "3 days ago" is counted from; the page gives one value for all its cards. */
  now: string;
  /** The actions row (UI-03 item 6), given by the features that own those actions. */
  actions?: ReactNode;
  /** "Noted by" (UI-03 item 7), given by the feature that owns it. */
  notedBy?: ReactNode;
}

export function FeedCard({ item, now, actions, notedBy }: FeedCardProps) {
  const isSystem = item.actor.kind === "system";
  const actor = actorWords(item.actor);
  // DEC-F035-COORD-04: a new confirmed interaction on a person or organisation is an interaction card (the owner calls it a post
  // card); every other change keeps this card.
  if (isInteractionItem(item)) {
    return <FeedInteractionCard item={item} actor={actor} sentence={feedSentence(sentenceFactsOf(item))} now={now} actions={actions} notedBy={notedBy} />;
  }
  return (
    <article className="feed-card" data-system={isSystem ? "true" : undefined} data-testid="feed-card" aria-label={`${actor}: ${feedSentence(sentenceFactsOf(item))}`}>
      <header className="feed-card-actor" data-testid="feed-actor">
        {isSystem ? <span className="feed-system-mark icon-alone icon-large"><Icon name="hub" /></span> : item.actor.kind === "you" ? null : <Avatar name={actor} besideName />}
        <span className="feed-actor-name">{actor}</span>
      </header>
      <p className="feed-sentence" data-testid="feed-sentence"><SentenceWithLink item={item} /></p>
      <p className="feed-meta chips-in-gap">
        <SensitivityBadge level={item.sensitivity as SensitivityLevel} />
        <RelativeTime instant={item.occurredOn} now={now} />
      </p>
      <div className="feed-trust"><CompactTrustLine sensitivity={item.sensitivity} trust={item.trust} /></div>
      {actions !== undefined && <div className="feed-actions toggle-actions" data-testid="feed-actions">{actions}</div>}
      {notedBy}
    </article>
  );
}
