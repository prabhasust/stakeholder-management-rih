// F-045 T051 (FR-003, FR-004, FR-015, NFR-UX-04; screen W2, `policy-watch-item`): one policy item or consultation with its key facts,
// the questions for response, the consultation paper, and the sections for suggestions, links and the submission. This page has no action
// button of its own: each section shows its buttons only when the reply's `actions` allows them, so a read-only user sees none. Item text is shown as text.
import { useCallback, useEffect, useId, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { InAppLink } from "../../shared/components/InAppLink";
import { LoadingState } from "../../shared/components/LoadingState";
import { formatDate, formatDateTime } from "../../shared/format/date-time";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { Card } from "../../shared/theme-components/Card";
import { Fact, FactList } from "../../shared/theme-components/FactList";
import { HeaderCard } from "../../shared/theme-components/HeaderCard";
import { Page } from "../../shared/theme-components/Page";
import type { PolicyWatchClient, WatchItemView } from "./policy-watch-client";
import { WATCH_WORDS } from "./policy-watch-messages";
import { POLICY_WATCH_PATH } from "./policy-watch-paths";
import { usePolicyWatchClient, usePolicyWatchLookups } from "./policy-watch-session";
import { NO_LOOKUPS, type WatchLookups } from "./watch-lookups";
import { LinksSection, SuggestionsSection } from "./WatchLinkSections";
import { SubmissionSection } from "./WatchSubmission";
import { kindIcon, WatchKind, WatchStatus } from "./WatchItemSignals";

type View =
  | { state: "loading" }
  | { state: "not-found" }
  | { state: "error"; message: string }
  | { state: "ready"; item: WatchItemView };

/** The address of a source link when it is a web address; any other kind of link (a script, for example) is not offered. */
function webAddress(link: string): string | undefined {
  try {
    const protocol = new URL(link).protocol;
    return protocol === "https:" || protocol === "http:" ? link : undefined;
  } catch {
    return undefined;
  }
}

function SourceLink({ link, words }: { link: string; words: string }) {
  const address = webAddress(link);
  if (address === undefined) return <span>{words}</span>;
  return <a href={address} target="_blank" rel="noopener noreferrer">{words}</a>;
}

interface BodyProps { item: WatchItemView; client: PolicyWatchClient; lookups: WatchLookups; onChanged: (item: WatchItemView) => void }

function WatchItemBody({ item, client, lookups, onChanged }: BodyProps) {
  const headingId = useId();
  return (
    <div data-testid="policy-watch-item" className="band-cards page-stack">
      <HeaderCard
        name={item.title} typeWord="Policy watch" icon={kindIcon(item.kind)} headingId={headingId}
        facts={[
          { label: "Kind", content: <WatchKind kind={item.kind} /> },
          ...(item.consultationStatus === undefined ? [] : [{ label: "Status", content: <WatchStatus status={item.consultationStatus} /> }]),
          { label: "Organisation", content: item.organisationName },
          ...(item.closesAt === undefined ? [] : [{ label: "Closes", content: formatDateTime(item.closesAt) }]),
        ]}
      />
      <div className="page-columns">
        <div className="page-stack">
          {item.questions !== undefined && (
            <Card title="Questions for response">
              <ol className="line-numbers">{item.questions.map((question, index) => <li key={index}>{question}</li>)}</ol>
            </Card>
          )}
          <SuggestionsSection client={client} lookups={lookups} item={item} onChanged={onChanged} />
          <LinksSection client={client} lookups={lookups} item={item} onChanged={onChanged} />
        </div>
        <div className="page-stack">
          <Card title="Dates and source">
            <FactList>
              <Fact label="Published">{formatDate(item.publishedAt)}</Fact>
              {item.opensAt !== undefined && <Fact label="Opens">{formatDateTime(item.opensAt)}</Fact>}
              <Fact label="Source"><SourceLink link={item.link} words="Open the source" /></Fact>
            </FactList>
          </Card>
          {item.paper !== undefined && (
            <Card title="Consultation paper">
              <ul className="line-list">
                <li>
                  <SourceLink link={item.paper.link} words={item.paper.title} />
                  {item.paper.publishedAt !== undefined && <p className="line-list-note">Published {formatDate(item.paper.publishedAt)}</p>}
                </li>
              </ul>
            </Card>
          )}
          <SubmissionSection client={client} item={item} onChanged={onChanged} />
        </div>
      </div>
    </div>
  );
}

export function WatchItem({ client, itemId, lookups = NO_LOOKUPS }: { client: PolicyWatchClient; itemId: string; lookups?: WatchLookups }) {
  const [view, setView] = useState<View>({ state: "loading" });

  const read = useCallback(async () => {
    setView({ state: "loading" });
    try {
      setView({ state: "ready", item: await client.getItem(itemId) });
    } catch (error) {
      const kind = error instanceof RecordsProblem ? error.kind : "unavailable";
      setView(kind === "not_found" ? { state: "not-found" } : { state: "error", message: problemMessage(kind, "read").lines.join(" ") });
    }
  }, [client, itemId]);
  useEffect(() => { void read(); }, [read]);

  return (
    <Page actions={<InAppLink path={POLICY_WATCH_PATH}>{WATCH_WORDS.backToList}</InAppLink>}>
      {view.state === "loading" && <LoadingState />}
      {view.state === "not-found" && <ErrorState message={WATCH_WORDS.notFound} />}
      {view.state === "error" && <ErrorState message={view.message} onTryAgain={() => { void read(); }} />}
      {view.state === "ready" && <WatchItemBody item={view.item} client={client} lookups={lookups} onChanged={(item) => setView({ state: "ready", item })} />}
    </Page>
  );
}

export function WatchItemPage({ itemId }: { itemId: string }) {
  return <WatchItem client={usePolicyWatchClient()} itemId={itemId} lookups={usePolicyWatchLookups()} />;
}
