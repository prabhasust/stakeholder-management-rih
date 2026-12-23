// F-033 T087 (FR-028, FR-029, NFR-005; UI-08): one knowledge session. The five steps with the session's own marked; only the actions the
// backend listed for this user (mark as held, attach the transcript, ask for suggestions, record the spot-check, close); and the
// proposals. With the AI unavailable the page says so in the approved words and offers "Add records yourself". The backend decides
// every step again and its refusal is shown in words, never as a code.
import { useCallback, useEffect, useId, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDate } from "../../shared/format/date-time";
import { RecordsProblem } from "../../shared/records/records-client";
import { problemMessage } from "../../shared/records/problem-messages";
import { Card } from "../../shared/theme-components/Card";
import { FormField } from "../../shared/theme-components/form-fields";
import { HeaderCard } from "../../shared/theme-components/HeaderCard";
import type { KnowledgeClient, KnowledgeSession, SessionProposal, SessionStep } from "./knowledge-client";
import { failureWords, isAiUnavailable, KNOWLEDGE_WORDS, STEP_WORDS, STEPS, stepOf } from "./knowledge-messages";
import { ProposalList } from "./ProposalList";
import { useKnowledgeClient } from "./knowledge-session";
import "./knowledge.css";

type View =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; session: KnowledgeSession; proposals: SessionProposal[] };

const readFailureWords = (error: unknown): string => problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines.join(" ");

function Steps({ session }: { session: KnowledgeSession }) {
  return (
    <ol aria-label="Steps" className="knowledge-steps">
      {STEPS.map((step, position) => (
        <li key={step} aria-current={position === stepOf(session) ? "step" : undefined}>{STEP_WORDS[step]}</li>
      ))}
    </ol>
  );
}

/** @param client the knowledge client; the page below gives it from the signed-in session */
export function SessionView({ client, sessionId }: { client: KnowledgeClient; sessionId: string }) {
  const [view, setView] = useState<View>({ state: "loading" });
  const [notice, setNotice] = useState<{ words: string; byHand: boolean }>();
  const [busy, setBusy] = useState(false);
  const headingId = useId();

  const read = useCallback(async () => {
    try {
      const session = await client.getSession(sessionId);
      const proposals = (await client.listProposals(sessionId)).proposals;
      setView({ state: "ready", session, proposals });
    } catch (error) {
      setView({ state: "error", message: readFailureWords(error) });
    }
  }, [client, sessionId]);
  useEffect(() => { void read(); }, [read]);

  /** Runs one change, shows its refusal in words, and reads the session again. */
  async function run(change: () => Promise<unknown>) {
    setBusy(true);
    setNotice(undefined);
    try {
      await change();
    } catch (error) {
      setNotice({ words: failureWords(error), byHand: isAiUnavailable(error) });
      return;
    } finally {
      setBusy(false);
    }
    await read();
  }

  if (view.state === "loading") return <LoadingState />;
  if (view.state === "error") return <ErrorState message={view.message} onTryAgain={() => { setView({ state: "loading" }); void read(); }} />;
  const { session, proposals } = view;
  const can = (action: KnowledgeSession["actions"][number]) => session.actions.includes(action);
  const step = (body: SessionStep) => run(() => client.changeStep({ idempotencyKey: crypto.randomUUID() }, session, body));

  async function attach(file: File | undefined) {
    if (file === undefined) return;
    await run(async () => client.attachDocument({ idempotencyKey: crypto.randomUUID() }, session, { fileName: file.name, text: await file.text() }));
  }

  // Only what the backend listed for this user, in the order of the steps.
  const actionButtons = [
    can("held") && <SecondaryButton key="held" label={KNOWLEDGE_WORDS.markHeld} disabled={busy} onClick={() => { void step({ step: "held" }); }} />,
    can("ask-proposals") && <SecondaryButton key="ask" label={KNOWLEDGE_WORDS.askForSuggestions} disabled={busy} onClick={() => { void run(() => client.requestProposals({ idempotencyKey: crypto.randomUUID() }, session.id)); }} />,
    can("spot-check") && <SecondaryButton key="spot-check" label={KNOWLEDGE_WORDS.spotCheck} disabled={busy} onClick={() => { void step({ step: "spot-check" }); }} />,
    can("close") && <SecondaryButton key="close" label={KNOWLEDGE_WORDS.close} disabled={busy} onClick={() => { void step({ step: "close" }); }} />,
  ].filter(Boolean);

  return (
    <section aria-labelledby={headingId} data-testid="session-page" className="band-cards page-stack">
      <HeaderCard
        name={session.title} typeWord="Knowledge session" icon="knowledge" headingId={headingId}
        facts={[
          { label: "Participant", content: session.participant.displayName },
          { label: "Facilitator", content: session.facilitator.displayName },
          { label: "Planned for", content: formatDate(`${session.date}T00:00:00+11:00`) },
          { label: "Records", content: `${session.recordsProposed} suggested, ${session.recordsConfirmed} confirmed` },
        ]}
      />
      <Card title="Progress">
        <div className="card-stack">
          <Steps session={session} />
          {can("attach-document") && (
            <FormField label={KNOWLEDGE_WORDS.attach} control={(control) => (
              <input {...control} type="file" accept=".txt,text/plain" disabled={busy} onChange={(event) => { void attach(event.target.files?.[0]); }} />
            )} />
          )}
          {actionButtons.length > 0 && <div className="record-cell-group">{actionButtons}</div>}
          {notice !== undefined && <p role="alert">{notice.words}</p>}
          {notice?.byHand === true && <p>{KNOWLEDGE_WORDS.addYourself}</p>}
        </div>
      </Card>
      <Card title="Suggested records">
        <ProposalList
          proposals={proposals} canDecide={can("decide-proposals")}
          onDecide={async (proposal, body) => { await client.decide({ idempotencyKey: crypto.randomUUID() }, session.id, proposal, body); await read(); }}
        />
      </Card>
    </section>
  );
}

/** @param sessionId the session the address names */
export function SessionPage({ sessionId }: { sessionId: string }) {
  return <SessionView client={useKnowledgeClient()} sessionId={sessionId} />;
}
