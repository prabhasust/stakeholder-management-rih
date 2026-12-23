// The weekly digest page (F-031 T082; FR-017, FR-018, FR-021; UI-08): what changed on the user's stakeholders in the week to the digest time, what
// is overdue, what is next, and for an S&E lead the new interactions by role. It is built by the backend when the page opens; this page only
// shows it. Each item is the record's name (a link where the record has a page), its kind and date, and its sensitivity in words. A refusal is
// told in plain words. Nothing here is written or suggested by AI.
import { useEffect, useState, type ReactNode } from "react";
import type { IconName } from "../../shared/components/icon-name";
import { InAppLink } from "../../shared/components/InAppLink";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { Card } from "../../shared/theme-components/Card";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { Page } from "../../shared/theme-components/Page";
import "../../shared/theme-components/home-look.css";
import { recordPathOf } from "../register/register-paths";
import type { DigestChangeItem, DigestRecordRef, DigestReviewItem, DigestRoleGroup, WeeklyDigest } from "./digest-client";
import { useDigestClient } from "./digest-session";
import { canberraDateWords, DIGEST_WORDS, dateWords } from "./digest-words";

/** The record's name, a link when it has a page. A position has no page yet, so it is the name alone. */
function RecordName({ record }: { record: DigestRecordRef }) {
  if (record.recordType === "person" || record.recordType === "organisation") {
    return <InAppLink path={recordPathOf(record.recordType, record.id)} previewOf={{ kind: record.recordType, id: record.id }}>{record.name}</InAppLink>;
  }
  if (record.recordType === "interaction") return <InAppLink path={`/interactions/${record.id}`}>{record.name}</InAppLink>;
  return <strong>{record.name}</strong>;
}

function ChangeLine({ item }: { item: DigestChangeItem }) {
  return (
    <li>
      <span className="line-list-words"><RecordName record={item.record} /> — {item.kind} on {canberraDateWords(item.date)}</span>
      <SensitivityBadge level={item.record.sensitivity} />
    </li>
  );
}

function ReviewLine({ item }: { item: DigestReviewItem }) {
  const when = item.reviewState === "overdue" ? `review overdue since ${dateWords(item.nextReviewDate)}` : `review due ${dateWords(item.nextReviewDate)}`;
  return (
    <li>
      <span className="line-list-words"><RecordName record={item.record} /> — {when}</span>
      <SensitivityBadge level={item.record.sensitivity} />
    </li>
  );
}

function Section({ title, icon, empty, children }: { title: string; icon: IconName; empty: string; children: ReactNode[] }) {
  return (
    <Card title={title} icon={icon}>
      {children.length === 0 ? <p>{empty}</p> : <ul className="line-list">{children}</ul>}
    </Card>
  );
}

function RoleGroup({ group }: { group: DigestRoleGroup }) {
  return (
    <div>
      <h3>{group.role.retired ? `${group.role.name} ${DIGEST_WORDS.retiredRole}` : group.role.name}</h3>
      <ul className="line-list">{group.interactions.map((item) => <ChangeLine key={item.record.id} item={item} />)}</ul>
    </div>
  );
}

function DigestBody({ digest }: { digest: WeeklyDigest }) {
  if (digest.empty) return <Card><EmptyNote icon="home" text={DIGEST_WORDS.nothingNew} /></Card>;
  return (
    <div className="page-stack">
      <div className="page-columns">
        <Section title={DIGEST_WORDS.whatChanged} icon="refresh" empty={DIGEST_WORDS.nothingChanged}>
          {digest.whatChanged.map((item) => <ChangeLine key={`${item.kind}-${item.record.id}`} item={item} />)}
        </Section>
        <div className="page-stack">
          <Section title={DIGEST_WORDS.whatIsOverdue} icon="overdue" empty={DIGEST_WORDS.nothingOverdue}>
            {digest.whatIsOverdue.map((item) => <ReviewLine key={item.record.id} item={item} />)}
          </Section>
          <Section title={DIGEST_WORDS.whatIsNext} icon="calendar" empty={DIGEST_WORDS.nothingNext}>
            {digest.whatIsNext.map((item) => <ReviewLine key={item.record.id} item={item} />)}
          </Section>
        </div>
      </div>
      {digest.newInteractionsByRole !== undefined && (
        <Card title={DIGEST_WORDS.newInteractionsByRole} icon="interactions">
          {digest.newInteractionsByRole.length === 0 ? <p>{DIGEST_WORDS.noNewInteractions}</p> : (
            <div className="line-blocks">{digest.newInteractionsByRole.map((group) => <RoleGroup key={group.role.id} group={group} />)}</div>
          )}
        </Card>
      )}
    </div>
  );
}

export default function DigestPage() {
  const client = useDigestClient();
  const [digest, setDigest] = useState<WeeklyDigest | undefined>(undefined);
  const [failure, setFailure] = useState<readonly string[] | undefined>(undefined);

  useEffect(() => {
    let current = true;
    client.getDigest().then(
      (next) => { if (current) setDigest(next); },
      (error: unknown) => { if (current) setFailure(problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines); },
    );
    return () => { current = false; };
  }, [client]);

  if (failure !== undefined) return <Page><div role="alert" data-testid="digest-page">{failure.map((line) => <p key={line}>{line}</p>)}</div></Page>;
  if (digest === undefined) return <Page><p data-testid="digest-page">Loading</p></Page>;
  return (
    <Page description={`For the week to ${dateWords(digest.digestDate)}`}>
      <div data-testid="digest-page" className="band-cards"><DigestBody digest={digest} /></div>
    </Page>
  );
}
