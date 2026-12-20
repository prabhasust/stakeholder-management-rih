// F-031 T068, T072 (FR-010, FR-011, FR-013, FR-015; UI-05): one Data quality list. Each row names the record (a link for a person or an
// organisation), its sensitivity in words, its steward, and every flag as an icon with a word. The actions on a row are those the
// backend says the user may take (`actions`); each door decides again. Recertify and Assign steward act here; Confirm opens F-014's
// confirm dialog; Change owner opens the record, where F-014's owner change lives. On a phone the rows stack as cards (stylesheet).
import { useCallback, useEffect, useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { StatusPill } from "../../shared/components/StatusPill";
import { leaverPartWord, reasonWord, reviewStateWord } from "../../shared/data-quality/data-quality-words";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { ConfirmRecord } from "../register/ConfirmRecord";
import { recordPathOf } from "../register/register-paths";
import type { DataQualityItem, ListId, ViewId } from "./data-quality-client";
import { useDataQualityClient } from "./data-quality-client-hooks";
import { RecertifyButton } from "./RecertifyButton";
import { StewardDialog } from "./StewardDialog";

const EMPTY_WORDS: Record<ListId, string> = {
  "reviews-due": "No reviews are due.",
  stale: "No records are stale.",
  unverified: "No records are unverified.",
  "no-steward": "Every record has a steward.",
  "leaver-handover": "Nothing is waiting to be handed over.",
};

interface Props {
  list: ListId;
  view: ViewId;
  /** Changes when a row action changed something, so the page reads the counts and measures again. */
  onChanged: (message?: string) => void;
}

/** A person or an organisation can be opened or confirmed; the other record types have no register page here. */
function registerKindOf(item: DataQualityItem): "person" | "organisation" | undefined {
  return item.recordType === "person" || item.recordType === "organisation" ? item.recordType : undefined;
}

function Row({ item, onChanged }: { item: DataQualityItem; onChanged: Props["onChanged"] }) {
  const kind = registerKindOf(item);
  const [assigning, setAssigning] = useState(false);
  const flags = item.reasons.map(reasonWord).filter((word): word is string => word !== undefined);
  const review = reviewStateWord(item.reviewState, item.nextReviewDate);
  return (
    <li data-testid={`dq-row-${item.id}`} className="data-quality-row">
      <div className="data-quality-row-name">
        {kind === undefined ? <strong>{item.name}</strong> : <InAppLink path={recordPathOf(kind, item.id)} previewOf={{ kind, id: item.id }}>{item.name}</InAppLink>}
        <SensitivityBadge level={item.sensitivity} />
      </div>
      <p className="data-quality-row-facts">
        <span>Steward: {item.steward === null ? "None" : item.steward.displayName}</span>
        <span> · {review}</span>
      </p>
      {item.leaver !== undefined && (
        <p className="data-quality-row-leaver">
          <span data-testid="dq-leaver">{item.leaver.displayName}</span>
          <span data-testid="dq-parts"> held: {(item.parts ?? []).map(leaverPartWord).join(", ")}</span>
        </p>
      )}
      <p className="data-quality-row-flags">
        {flags.map((word) => <span key={word} data-testid="dq-flag"><StatusPill tone={word === "Left" ? "steady" : "cooling"} word={word} /></span>)}
      </p>
      <div className="data-quality-row-actions">
        {item.actions.mayRecertify && <RecertifyButton item={item} onResult={(message) => onChanged(message)} />}
        {item.actions.mayAssignSteward && <SecondaryButton label="Assign steward" onClick={() => setAssigning(true)} />}
        {item.actions.mayConfirm && kind !== undefined && <ConfirmRecord kind={kind} id={item.id} version={item.version} onChanged={() => onChanged()} />}
        {item.actions.mayChangeOwner && kind !== undefined && <InAppLink path={recordPathOf(kind, item.id)}>Change owner</InAppLink>}
      </div>
      {assigning && <StewardDialog item={item} onClose={() => setAssigning(false)} onSaved={() => onChanged()} />}
    </li>
  );
}

export function DataQualityList({ list, view, onChanged }: Props) {
  const client = useDataQualityClient();
  const [items, setItems] = useState<readonly DataQualityItem[] | undefined>(undefined);
  const [next, setNext] = useState<string | null>(null);
  const [failure, setFailure] = useState<readonly string[] | undefined>(undefined);
  const [reads, setReads] = useState(0);

  useEffect(() => {
    let current = true;
    setItems(undefined);
    setFailure(undefined);
    client.listItems(list, { view }).then(
      (page) => { if (current) { setItems(page.items); setNext(page.nextCursor ?? null); } },
      (error: unknown) => { if (current) setFailure(problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines); },
    );
    return () => { current = false; };
  }, [client, list, view, reads]);

  const more = useCallback(async () => {
    if (next === null) return;
    const page = await client.listItems(list, { view, cursor: next });
    setItems((earlier) => [...(earlier ?? []), ...page.items]);
    setNext(page.nextCursor ?? null);
  }, [client, list, view, next]);

  // A row action changed a record: read this list again and tell the page, which reads its counts again.
  const changed = (message?: string) => { setReads((count) => count + 1); onChanged(message); };

  if (failure !== undefined) return <div role="alert">{failure.map((line) => <p key={line}>{line}</p>)}</div>;
  if (items === undefined) return <p>Loading</p>;
  if (items.length === 0) return <EmptyNote icon="data-quality" text={EMPTY_WORDS[list]} />;
  return (
    <>
      <ul className="data-quality-list" aria-label={`${list} records`}>
        {items.map((item) => <Row key={`${item.recordType}:${item.id}`} item={item} onChanged={changed} />)}
      </ul>
      {next !== null && <SecondaryButton label="Show more" onClick={() => { void more(); }} />}
    </>
  );
}
