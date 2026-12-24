// The Settings section of the admin area (F-034 FR-009 to FR-013, FR-024, FR-030; admin-area-ui.md section 3).
// - One card per setting the backend lists, in its order, under five group headings. The cards are made from each setting's
//   definition, so a setting a later feature adds appears and saves here with no change (FR-012).
// - A setting is changed in place: **Change** opens the editor of its kind, **Save** checks the value in the browser, then sends it
//   as one user action through `useSave` (one Idempotency-Key, `If-Match` from the version read, what was typed kept on a refusal).
// - "Saved" is shown only after a 2xx. A stale version offers **Reload**. A read-only setting has no control, and the AI switch
//   never calls its own route from here (FR-013, T-ASET-10).
import { useCallback, useEffect, useState } from "react";
import { SecondaryButton } from "../../../shared/components/SecondaryButton";
import { problemMessage } from "../../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../../shared/records/records-client";
import { useSave } from "../../../shared/records/useSave";
import { Card } from "../../../shared/theme-components/Card";
import { settingSaveMessage, SETTING_WORDS, type SettingSaveMessage } from "../admin-messages";
import type { AdminSettingEntry, AdminSettingView } from "../api/admin-client";
import { useAdminClient } from "../api/admin-session";
import "../admin.css";
import { SettingEditor } from "./SettingEditor";
import { checkedDraft, displayValue, draftOf, GROUPS, groupOf, limitWords, muteWords, type SettingDraft } from "./setting-rules";

type Read =
  | { state: "loading" }
  | { state: "failed"; kind: ProblemKind }
  | { state: "ready"; entries: AdminSettingEntry[] };

/** A listed row that has a definition and can be shown (not a stored row with none). */
const isDefined = (entry: AdminSettingEntry): entry is AdminSettingView => "name" in entry;

/** What a card says about a setting it can show: its value, what it does, what it started from, and any reason it is fixed. */
function CardFacts({ setting }: { setting: AdminSettingView }) {
  const mute = muteWords(setting);
  return (
    <>
      <p className="admin-value">{displayValue(setting, setting.value)}</p>
      <p>{`What it does: ${setting.description}`}</p>
      <p>{`Started from: ${displayValue(setting, setting.fsDefault)}`}</p>
      {mute !== undefined && <p>{mute}</p>}
      {setting.key === "measure.target.use" && <p>{SETTING_WORDS.useTarget}</p>}
    </>
  );
}

/** One setting's card: its facts, and for a changeable one the editor that opens in place. */
export function SettingCard({ setting, onSaved, onReload, startEditing = false }: {
  setting: AdminSettingView; onSaved: (saved: AdminSettingView) => void; onReload: () => void;
  /** The editor is open from the start: the Success measures section opens a target in place (FR-024). */
  startEditing?: boolean;
}) {
  const client = useAdminClient();
  const { state, save } = useSave();
  const [draft, setDraft] = useState<SettingDraft | undefined>(startEditing && setting.change === "here" ? draftOf(setting, setting.value) : undefined);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [refusal, setRefusal] = useState<SettingSaveMessage | undefined>(undefined);
  const [saved, setSaved] = useState(false);

  const readable = setting.state === "readable";
  const canChange = readable && setting.change === "here";

  async function submit() {
    if (state.saving || draft === undefined) return;
    setRefusal(undefined);
    setSaved(false);
    const checked = checkedDraft(setting, draft);
    if (!checked.ok) { setFieldError(checked.words); return; }
    setFieldError(undefined);
    let reply: AdminSettingView | undefined;
    const results = await save([{
      // The same key and value after a failure reuse the call's key, so a change the hub could not confirm is never applied twice.
      id: `change-${setting.key}`, label: `Change ${setting.name}`, value: JSON.stringify(checked.value),
      send: async (idempotencyKey) => { reply = await client.changeAdminSetting(setting.key, checked.value, setting.version ?? "", idempotencyKey); },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      const message = settingSaveMessage({ kind: failed.kind, field: failed.field }, limitWords(setting));
      // A refused value is told beside the field, once; any other refusal is told below the editor.
      if (failed.kind === "bad_request" && failed.field === "value") setFieldError(message.lines[0]);
      else setRefusal(message);
    } else if (results !== undefined && reply !== undefined) {
      setDraft(undefined);
      setSaved(true);
      onSaved(reply);
    }
  }

  return (
    <div data-testid={`admin-setting-${setting.key}`}>
      <Card title={setting.name}>
        <div className="card-stack compact-buttons">
        {!readable && <p>{SETTING_WORDS.cannotBeRead}</p>}
        {readable && <CardFacts setting={setting} />}
        {setting.change === "read-only" && setting.readOnlyReason !== undefined && <p>{setting.readOnlyReason}</p>}
        {setting.key === "ai.enabled" && <p>{SETTING_WORDS.noAiScreen}</p>}
        {saved && <p role="status">{SETTING_WORDS.saved}</p>}
        {draft !== undefined && (
          <form noValidate className="form-stack" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            <SettingEditor setting={setting} draft={draft} onChange={setDraft} error={fieldError} disabled={state.saving} />
            {refusal !== undefined && (
              <div role="alert">
                {refusal.lines.map((line) => <p key={line}>{line}</p>)}
                {refusal.reload && <SecondaryButton label="Reload" onClick={onReload} />}
              </div>
            )}
            <div className="admin-buttons">
              <button type="submit" className="button-primary" disabled={state.saving}>{state.saving ? "Saving" : "Save"}</button>
              <SecondaryButton label="Cancel" onClick={() => { setDraft(undefined); setFieldError(undefined); setRefusal(undefined); }} disabled={state.saving} />
            </div>
          </form>
        )}
        {canChange && draft === undefined && (
          <div className="admin-buttons">
            <SecondaryButton label="Change" name="Change" onClick={() => { setSaved(false); setFieldError(undefined); setRefusal(undefined); setDraft(draftOf(setting, setting.value)); }} />
          </div>
        )}
        </div>
      </Card>
    </div>
  );
}

export function SettingsSection() {
  const client = useAdminClient();
  const [read, setRead] = useState<Read>({ state: "loading" });
  const [reads, setReads] = useState(0);

  // Reads the settings again when `reads` is bumped (Reload, Try again).
  useEffect(() => {
    let current = true;
    setRead({ state: "loading" });
    client.readAdminSettings().then(
      (entries) => { if (current) setRead({ state: "ready", entries }); },
      (error: unknown) => { if (current) setRead({ state: "failed", kind: error instanceof RecordsProblem ? error.kind : "unavailable" }); },
    );
    return () => { current = false; };
  }, [client, reads]);

  const readAgain = useCallback(() => setReads((count) => count + 1), []);
  const replace = (saved: AdminSettingView) => setRead((now) => (now.state === "ready"
    ? { state: "ready", entries: now.entries.map((entry) => (entry.key === saved.key ? saved : entry)) }
    : now));

  if (read.state === "loading") return <p data-testid="admin-settings-section">Loading the settings</p>;
  if (read.state === "failed") {
    return (
      <div data-testid="admin-settings-section" role="alert">
        <Card>
          {problemMessage(read.kind, "read").lines.map((line) => <p key={line}>{line}</p>)}
          <SecondaryButton label="Try again" onClick={readAgain} />
        </Card>
      </div>
    );
  }
  const defined = read.entries.filter(isDefined);
  const unknown = read.entries.filter((entry) => !isDefined(entry));
  return (
    <div data-testid="admin-settings-section" className="band-cards page-stack">
      {GROUPS.map((group) => {
        const settings = defined.filter((setting) => groupOf(setting) === group);
        // A stored row with no definition has no group of its own: it is listed last, with the words that it cannot be read.
        const strays = group === "Read only" ? unknown : [];
        if (settings.length === 0 && strays.length === 0) return null;
        return (
          <section key={group} aria-label={group} className="page-stack">
            <h3 className="section-title">{group}</h3>
            <div className="record-card-grid">
            {settings.map((setting) => <SettingCard key={setting.key} setting={setting} onSaved={replace} onReload={readAgain} />)}
            {strays.map((stray) => (
              <div key={stray.key} data-testid={`admin-setting-${stray.key}`}>
                <Card title={stray.key}><p>{SETTING_WORDS.cannotBeRead}</p></Card>
              </div>
            ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
