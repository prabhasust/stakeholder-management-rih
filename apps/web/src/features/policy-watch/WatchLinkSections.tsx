// F-045 T065 (FR-007, FR-008, FR-009, FR-015, NFR-UX-10; screen W2): the "Suggested links" and "Linked issues and people" sections of a watch
// item page. A button appears only when the reply's `actions` allows it, so a read-only user sees the lists and no buttons; the backend
// still decides every change. After a change the page shows the item the reply gives, so it never shows a state the hub did not confirm.
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Card } from "../../shared/theme-components/Card";
import "../../shared/theme-components/home-look.css";
import type { PolicyWatchClient, WatchItemView } from "./policy-watch-client";
import { WATCH_WORDS } from "./policy-watch-messages";
import type { WatchLookups } from "./watch-lookups";
import { WatchAcceptDialog } from "./WatchAcceptDialog";
import { WatchLinkDialog } from "./WatchLinkDialog";
import { useWatchWrite } from "./useWatchWrite";

interface SectionProps {
  client: PolicyWatchClient;
  lookups: WatchLookups;
  item: WatchItemView;
  onChanged: (item: WatchItemView) => void;
}

type SuggestedPerson = WatchItemView["suggestions"]["people"][number];

export function SuggestionsSection({ client, lookups, item, onChanged }: SectionProps) {
  const write = useWatchWrite();
  const [accepting, setAccepting] = useState<SuggestedPerson>();
  const { people, issues, moreNotShown } = item.suggestions;

  async function decide(targetKind: "person" | "issue", targetId: string, outcome: "accept" | "reject") {
    const saved = await write.send(`${outcome}:${item.id}:${targetKind}:${targetId}`,
      (key) => client.decideSuggestion(key, item.id, { targetKind, targetId, outcome }));
    if (saved !== undefined) onChanged(saved);
  }

  // A plain function, not a component, so the buttons keep their place (and focus) when the section draws again.
  function buttonsFor(name: string, onAccept: () => void, onReject: () => void) {
    if (!item.actions.decide) return null;
    return (
      <span className="line-list-end">
        <SecondaryButton label={WATCH_WORDS.accept} name={`${WATCH_WORDS.accept} ${name}`} onClick={onAccept} disabled={write.saving} />
        <SecondaryButton label={WATCH_WORDS.reject} name={`${WATCH_WORDS.reject} ${name}`} onClick={onReject} disabled={write.saving} />
      </span>
    );
  }

  return (
    <Card title={WATCH_WORDS.suggestedLinks}>
      <div data-testid="watch-suggestions" className="card-stack">
        {people.length === 0 && issues.length === 0 ? <p>{WATCH_WORDS.noSuggestions}</p> : (
          <ul className="line-list">
            {people.map((person) => (
              <li key={person.personId}>
                <span className="line-list-words">{person.fullName}{person.positionTitle === undefined ? "" : `, ${person.positionTitle}`}, {person.organisationName}</span>
                {buttonsFor(person.fullName, () => { write.clear(); setAccepting(person); }, () => { void decide("person", person.personId, "reject"); })}
              </li>
            ))}
            {issues.map((issue) => (
              <li key={issue.issueId}>
                <span className="line-list-words">{issue.title}</span>
                {buttonsFor(issue.title, () => { void decide("issue", issue.issueId, "accept"); }, () => { void decide("issue", issue.issueId, "reject"); })}
              </li>
            ))}
          </ul>
        )}
        {moreNotShown && <p>{WATCH_WORDS.moreSuggestions}</p>}
        {write.problem !== undefined && <p role="alert">{write.problem}</p>}
      </div>
      {accepting !== undefined && (
        <WatchAcceptDialog client={client} lookups={lookups} itemId={item.id} person={accepting}
          onSaved={(saved) => { setAccepting(undefined); onChanged(saved); }} onClose={() => setAccepting(undefined)} />
      )}
    </Card>
  );
}

export function LinksSection({ client, lookups, item, onChanged }: SectionProps) {
  const write = useWatchWrite();
  const [linking, setLinking] = useState(false);

  async function remove(linkId: string, version: string) {
    const saved = await write.send(`remove:${item.id}:${linkId}`, (key) => client.removeLink(key, item.id, linkId, version));
    if (saved !== undefined) onChanged(saved);
  }

  return (
    <Card title={WATCH_WORDS.linkedHeading}>
      <div data-testid="watch-links" className="card-stack">
        {item.links.length === 0 ? <p>{WATCH_WORDS.noLinks}</p> : (
          <ul className="line-list">
            {item.links.map((link) => {
              const name = link.person?.fullName ?? link.issue?.title ?? "";
              return (
                <li key={link.linkId}>
                  <span className="line-list-words">
                    {name}
                    {link.roleName !== undefined && ` (${link.roleName})`}
                    {link.issue !== undefined && ` (${link.issue.issueStatus === "open" ? WATCH_WORDS.statusOpen : WATCH_WORDS.statusClosed})`}
                  </span>
                  {item.actions.unlink && (
                    <SecondaryButton label="Remove" name={`Remove link to ${name}`} onClick={() => { void remove(link.linkId, link.version); }} disabled={write.saving} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {write.problem !== undefined && <p role="alert">{write.problem}</p>}
        {item.actions.link && <SecondaryButton label={WATCH_WORDS.linkByHand} onClick={() => setLinking(true)} />}
      </div>
      {linking && <WatchLinkDialog client={client} lookups={lookups} itemId={item.id} onSaved={(saved) => { setLinking(false); onChanged(saved); }} onClose={() => setLinking(false)} />}
    </Card>
  );
}
