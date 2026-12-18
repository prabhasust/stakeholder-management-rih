// F-024 T093 (UI-02 History; FR-021, FR-022): the History section of a document's page, newest first. Each entry says
// what happened, who did it and when, and for a change the earlier and new values. The backend leaves out an entry
// naming a record or person the user may not open, so the section shows every entry it is given. A long history is
// read 100 entries at a time with "Show more".
import { useEffect, useMemo, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDateTime } from "../../shared/format/date-time";
import { problemMessage } from "../../shared/records/problem-messages";
import { Card } from "../../shared/theme-components/Card";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterClient } from "../register/register-session";
import { useRegisterRead } from "../register/useRegisterRead";
import type { DocumentHistoryPage, DocumentPageView } from "./document-client";
import { changedFieldOf, historyHeadline, historyValueWords, type HistoryEntry, type HistoryNames } from "./document-history-words";
import { useDocumentClient } from "./document-session";

/** At most 20 pages of 100 topics, as the register's own choice lists read them. */
const MOST_TOPIC_PAGES = 20;

/**
 * The names the entries need. People come from what the page and the entries already carry (the responsible person
 * and each entry's author). Document types and topics are read only when an entry changed one; if that read fails,
 * the value reads "Not shown" and the rest of the section is unaffected.
 */
function useHistoryNames(view: DocumentPageView, entries: readonly HistoryEntry[]): HistoryNames {
  const client = useDocumentClient();
  const register = useRegisterClient();
  const needsTypes = entries.some((entry) => changedFieldOf(entry) === "documentType");
  const needsTopics = entries.some((entry) => changedFieldOf(entry) === "topics");
  const [types, setTypes] = useState(new Map<string, string>());
  const [topics, setTopics] = useState(new Map<string, string>());

  useEffect(() => {
    if (!needsTypes) return undefined;
    let current = true;
    client.getDocumentSettings().then((settings) => {
      const listed = settings.types.value?.types ?? [];
      if (current) setTypes(new Map(listed.map((type) => [type.code, type.active ? type.name : `${type.name} (retired)`])));
    }).catch(() => undefined);
    return () => { current = false; };
    // Read once, when an entry first needs it; the clients are made anew on each render and are no reason to read again.
  }, [needsTypes]);

  useEffect(() => {
    if (!needsTopics) return undefined;
    let current = true;
    (async () => {
      const named = new Map<string, string>();
      let cursor: string | undefined;
      for (let page = 0; page < MOST_TOPIC_PAGES; page += 1) {
        const read = await register.listReferenceValues("topic", { pageSize: 100, cursor });
        for (const topic of read.values) named.set(topic.id.toLowerCase(), topic.active ? topic.name : `${topic.name} (retired)`);
        cursor = read.nextCursor;
        if (cursor === undefined) break;
      }
      if (current) setTopics(named);
    })().catch(() => undefined);
    return () => { current = false; };
  }, [needsTopics]);

  return useMemo(() => {
    const people = new Map<string, string>([[view.highlights.responsiblePerson.id.toLowerCase(), view.highlights.responsiblePerson.displayName]]);
    for (const entry of entries) people.set(entry.by.id.toLowerCase(), entry.by.displayName);
    const held = view.details.documentType;
    return {
      typeName: (code) => types.get(code) ?? (code === held.code ? held.name : undefined),
      topicName: (id) => topics.get(id),
      personName: (hubUserId) => people.get(hubUserId),
    };
  }, [view, entries, types, topics]);
}

function HistoryItem({ entry, names }: { entry: HistoryEntry; names: HistoryNames }) {
  const field = changedFieldOf(entry);
  return (
    <li className="documents-history-item" data-testid="history-entry">
      <p className="documents-history-headline">{historyHeadline(entry)}</p>
      <p className="documents-history-meta">{entry.by.displayName}, {formatDateTime(entry.on)}</p>
      {field !== undefined && (
        <>
          <p>Earlier: {historyValueWords(field, entry.from, names)}</p>
          <p>New: {historyValueWords(field, entry.to, names)}</p>
        </>
      )}
    </li>
  );
}

function HistoryEntries({ view, first }: { view: DocumentPageView; first: DocumentHistoryPage }) {
  const client = useDocumentClient();
  const [entries, setEntries] = useState<HistoryEntry[]>(first.entries);
  const [cursor, setCursor] = useState(first.nextCursor);
  const [moreFailed, setMoreFailed] = useState<string>();
  const names = useHistoryNames(view, entries);

  async function showMore() {
    setMoreFailed(undefined);
    try {
      const next = await client.listDocumentHistory(view.driveId, view.itemId, { cursor });
      setEntries((shown) => [...shown, ...next.entries]);
      setCursor(next.nextCursor);
    } catch {
      setMoreFailed(problemMessage("unavailable", "read").lines.join(" "));
    }
  }

  if (entries.length === 0) return <p>Nothing has happened to this document yet.</p>;
  return (
    <>
      <ol className="documents-list">
        {/* Entries have no id of their own; their place in the list is fixed once read. */}
        {entries.map((entry, index) => <HistoryItem key={index} entry={entry} names={names} />)}
      </ol>
      {cursor !== undefined && <SecondaryButton label="Show more" onClick={() => void showMore()} />}
      {moreFailed !== undefined && <p role="alert">{moreFailed}</p>}
    </>
  );
}

/** The History section; it reads again whenever the page does (a new version is a new read). */
export function DocumentHistory({ view }: { view: DocumentPageView }) {
  const client = useDocumentClient();
  const { state, tryAgain } = useRegisterRead(`document-history:${view.id}:${view.version}`, () => client.listDocumentHistory(view.driveId, view.itemId, {}));
  return (
    <Card title="History" testId="document-history">
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(first) => <HistoryEntries view={view} first={first} />}
      </ReadStateView>
    </Card>
  );
}
