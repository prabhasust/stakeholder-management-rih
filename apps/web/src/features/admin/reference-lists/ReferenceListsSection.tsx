// The Reference lists section of the admin area (F-034 FR-001 to FR-004, FR-018, FR-030; admin-area-ui.md section 2).
// - The screen reads the whole chosen list (retired values included) before it offers any action, so no action is offered on
//   part of a list.
// - Every change goes through F-014's reference-value doors by the admin client, as one user action through `useSave`.
// - "Saved" is shown only after a 2xx. A refusal shows its words; a stale version also offers **Reload**.
import { useCallback, useEffect, useState } from "react";
import { StatusPill } from "../../../shared/components/StatusPill";
import { PrimaryButton } from "../../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../../shared/components/SecondaryButton";
import { RecordsProblem, type ProblemKind } from "../../../shared/records/records-client";
import { problemMessage } from "../../../shared/records/problem-messages";
import { useSave } from "../../../shared/records/useSave";
import { BandPanel } from "../../../shared/theme-components/BandPanel";
import { Card } from "../../../shared/theme-components/Card";
import { EmptyNote } from "../../../shared/theme-components/EmptyNote";
import { FilterPills } from "../../../shared/theme-components/FilterPills";
import { ListRow } from "../../../shared/theme-components/ListRow";
import type { AdminReferenceList, ReferenceValue } from "../api/admin-client";
import { useAdminClient } from "../api/admin-session";
import { referenceSaveMessage, REFERENCE_LIST_LABELS, REFERENCE_WORDS, type ReferenceSaveMessage } from "../admin-messages";
import "../admin.css";
import { ReferenceValueForm, type FormMode } from "./ReferenceValueForm";
import { LIST_SHAPES, MAX_ORDERED_VALUES } from "./reference-list-rules";
import { ReorderControls, type MoveDirection } from "./ReorderControls";

const LISTS = Object.keys(REFERENCE_LIST_LABELS) as AdminReferenceList[];
const PICKER = LISTS.map((list) => ({ value: list, label: REFERENCE_LIST_LABELS[list] }));

type Read =
  | { state: "loading" }
  | { state: "failed"; kind: ProblemKind }
  | { state: "ready"; values: ReferenceValue[] };

interface OpenForm { mode: FormMode; existing?: ReferenceValue }

/** The second line of a row: what the list shows besides the name, in words. */
function detailsOf(value: ReferenceValue, all: readonly ReferenceValue[]): string {
  const parts: string[] = [];
  if (value.side !== undefined) parts.push(value.side === "client" ? "Client side" : "Stakeholder side");
  if (value.internalOnly === true) parts.push("Internal only");
  const parent = all.find((other) => other.id === value.parent);
  if (parent !== undefined) parts.push(`Under ${parent.name}`);
  if (value.liveFromRelease !== undefined) parts.push(`Live from ${value.liveFromRelease}`);
  if (value.description) parts.push(value.description);
  return parts.join(" · ");
}

/** The list with the value at `index` swapped with its neighbour: the whole list in its new order. */
function movedList(values: readonly ReferenceValue[], index: number, direction: MoveDirection): ReferenceValue[] {
  const next = [...values];
  const other = direction === "up" ? index - 1 : index + 1;
  [next[index], next[other]] = [next[other]!, next[index]!];
  return next;
}

export function ReferenceListsSection({ initialList = "role" }: { initialList?: AdminReferenceList }) {
  const client = useAdminClient();
  const { state, save } = useSave();
  const [list, setList] = useState<AdminReferenceList>(initialList);
  const [read, setRead] = useState<Read>({ state: "loading" });
  const [reads, setReads] = useState(0);
  const [form, setForm] = useState<OpenForm | undefined>(undefined);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [refusal, setRefusal] = useState<ReferenceSaveMessage | undefined>(undefined);

  // Reads the chosen list again when the list changes or `reads` is bumped (after a save, Reload or Try again).
  useEffect(() => {
    let current = true;
    setRead({ state: "loading" });
    client.readReferenceList(list).then(
      (values) => { if (current) setRead({ state: "ready", values }); },
      (error: unknown) => { if (current) setRead({ state: "failed", kind: error instanceof RecordsProblem ? error.kind : "unavailable" }); },
    );
    return () => { current = false; };
  }, [client, list, reads]);

  const readAgain = useCallback(() => setReads((count) => count + 1), []);
  const choose = (next: string) => { setList(next as AdminReferenceList); setStatus(undefined); setRefusal(undefined); setForm(undefined); };
  const reload = () => { setRefusal(undefined); setStatus(undefined); readAgain(); };
  const saved = () => { setForm(undefined); setRefusal(undefined); setStatus(REFERENCE_WORDS.saved); readAgain(); };

  /** One user action from a row: sends the call, then reads the list again or shows the refusal. */
  async function act(id: string, label: string, body: unknown, send: (idempotencyKey: string) => Promise<unknown>, situation: { side?: "stakeholder" | "client" } = {}) {
    setStatus(undefined);
    setRefusal(undefined);
    const results = await save([{ id, label, value: JSON.stringify(body), send: async (key) => { await send(key); } }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") setRefusal(referenceSaveMessage({ kind: failed.kind, field: failed.field }, situation));
    else if (results !== undefined) saved();
  }

  // A refused retire is "the last active role on this side" only while another role is still active on another side; when this
  // is the last active value of the whole list, the list words are the true ones.
  const setActive = (value: ReferenceValue, active: boolean, values: readonly ReferenceValue[]) => {
    const otherActive = values.filter((other) => other.active && other.id !== value.id).length;
    return act(`change-${value.id}`, active ? "Reinstate" : "Retire", { active },
      (key) => client.changeReferenceValue(list, value.id, { active }, value.version, key), { side: otherActive > 0 ? value.side : undefined });
  };

  const move = (values: readonly ReferenceValue[], index: number, direction: MoveDirection) => {
    const next = movedList(values, index, direction);
    const body = next.map((value) => ({ id: value.id, version: String(value.version) }));
    return act(`reorder-${list}`, "Move", body, (key) => client.reorderReferenceValues(list, body, key));
  };

  const shape = LIST_SHAPES[list];

  return (
    <div data-testid="reference-lists-section" className="band-cards page-stack">
      <BandPanel area="Admin" title="Reference lists" icon="admin">
        <div className="band-panel-body">
          <FilterPills label="Reference list" value={list} options={PICKER} onChange={choose} />
        </div>
      </BandPanel>
      <Card title={REFERENCE_LIST_LABELS[list]} icon="list" aside={read.state === "ready" && shape.canAdd
        ? <PrimaryButton label="Add value" onClick={() => { setStatus(undefined); setRefusal(undefined); setForm({ mode: "add" }); }} />
        : undefined}>
        {read.state === "loading" && <p>Loading the list</p>}
        {read.state === "failed" && (
          <div role="alert">
            {problemMessage(read.kind, "read").lines.map((line) => <p key={line}>{line}</p>)}
            <SecondaryButton label="Try again" onClick={readAgain} />
          </div>
        )}
        {read.state === "ready" && (
          <div className="card-stack compact-buttons">
            {status !== undefined && <p role="status" data-testid="reference-status">{status}</p>}
            {refusal !== undefined && !form && (
              <div role="alert" data-testid="reference-problem">
                {refusal.lines.map((line) => <p key={line}>{line}</p>)}
                {refusal.reload && <SecondaryButton label="Reload" onClick={reload} />}
              </div>
            )}
            {!shape.canAdd && <p>{REFERENCE_WORDS.scaleFixed}</p>}
            {shape.ordered && read.values.length > MAX_ORDERED_VALUES && <p>{REFERENCE_WORDS.orderTooLong}</p>}
            {read.values.length === 0
              ? <EmptyNote icon="list" text="This list has no values yet." />
              : (
                <ul className="admin-rows">
                  {read.values.map((value, index) => (
                    <li key={value.id} className="admin-row" data-testid="reference-value-row" data-value-id={value.id}>
                      <ListRow icon="list" title={<span data-testid="reference-value-name">{value.name}</span>} secondary={detailsOf(value, read.values) || undefined}>
                        <StatusPill tone={value.active ? "good" : "steady"} word={value.active ? "Active" : "Retired"} />
                      </ListRow>
                      <div className="admin-row-actions">
                        <SecondaryButton label="Rename" name={`Rename ${value.name}`} onClick={() => setForm({ mode: "rename", existing: value })} />
                        {(shape.description || shape.parent || shape.liveFromRelease || shape.internalOnly) && (
                          <SecondaryButton label="Edit details" name={`Edit details ${value.name}`} onClick={() => setForm({ mode: "details", existing: value })} />
                        )}
                        {shape.ordered && read.values.length <= MAX_ORDERED_VALUES && (
                          <ReorderControls name={value.name} isFirst={index === 0} isLast={index === read.values.length - 1}
                            disabled={state.saving} onMove={(direction) => { void move(read.values, index, direction); }} />
                        )}
                        <SecondaryButton label={value.active ? "Retire" : "Reinstate"} name={`${value.active ? "Retire" : "Reinstate"} ${value.name}`}
                          disabled={state.saving} onClick={() => { void setActive(value, !value.active, read.values); }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            {form !== undefined && (
              <ReferenceValueForm mode={form.mode} list={list} existing={form.existing} values={read.values}
                onClose={() => setForm(undefined)} onSaved={saved} />
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
