// The owner picker (F-014 UI-05; FR-012, FR-014, FR-015): a dialog listing the hub's internal people, to choose an
// owner from. It reads them through the list door with `personType=internal`; internal people are hub-wide at General,
// so every role holder may read them. Each internal person's card carries `hubUser`, the paired hub user's id, and that
// is what the picker gives back: an owner is a hub user, not a record. A person with no pair yet is shown but cannot be
// chosen. Save hands the choice to `onChoose`; a refusal it returns is shown here and the dialog stays open.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import type { StakeholderCard } from "./register-client";
import { useRegisterClient } from "./register-session";

/** The most internal people the picker reads: 10 pages of 100 (the hub has far fewer hub users). */
const MAX_PAGES = 10;

interface InternalPerson {
  id: string;
  displayName: string;
  hubUser: string | undefined;
}

export interface OwnerPickerProps {
  /** The dialog's heading and name: "Change primary owner" or "Add secondary owner". */
  title: string;
  /** Saves the choice. Resolves with the words of a refusal to show, or nothing when it was saved. */
  onChoose: (hubUser: string) => Promise<readonly string[] | void>;
  onClose: () => void;
  /** Hub users who may not be chosen here (the current owners). */
  exclude?: readonly string[];
}

/** Every internal person the list door gives, page by page. */
async function internalPeople(list: ReturnType<typeof useRegisterClient>["listStakeholders"]): Promise<InternalPerson[]> {
  const people: InternalPerson[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const read = await list({ kind: "person", personType: "internal", pageSize: 100, cursor });
    for (const card of read.cards as StakeholderCard[]) {
      const hubUser = (card as { hubUser?: string }).hubUser;
      people.push({ id: card.id, displayName: card.displayName === "" ? "Unnamed person" : card.displayName, hubUser });
    }
    cursor = read.nextCursor ?? undefined;
    if (cursor === undefined) break;
  }
  return people;
}

export function OwnerPicker({ title, onChoose, onClose, exclude = [] }: OwnerPickerProps) {
  const client = useRegisterClient();
  const headingId = useId();
  const [people, setPeople] = useState<InternalPerson[] | undefined>(undefined);
  const [readFailed, setReadFailed] = useState(false);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<readonly string[] | undefined>(undefined);

  useEffect(() => {
    let current = true;
    internalPeople(client.listStakeholders)
      .then((read) => { if (current) setPeople(read); })
      .catch(() => { if (current) setReadFailed(true); });
    return () => { current = false; };
  }, [client]);

  // Escape closes the dialog wherever focus is (UI-08): the button that opened it is gone, so focus may be on the page.
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function save() {
    if (chosen === undefined || saving) return;
    setSaving(true);
    const refused = await onChoose(chosen);
    setSaving(false);
    setRefusal(refused === undefined || refused.length === 0 ? undefined : refused);
  }

  const offered = (people ?? []).filter((person) => person.hubUser === undefined || !exclude.includes(person.hubUser));
  return (
    <div role="dialog" aria-modal="true" aria-labelledby={headingId} data-testid="owner-picker"
      style={{ border: "1px solid var(--color-border)", padding: "var(--space-2)", display: "flex", flexDirection: "column", gap: "var(--space-1)", maxWidth: "100%" }}>
      <h4 id={headingId} style={{ margin: 0 }}>{title}</h4>
      {people === undefined && !readFailed && <p>Loading people</p>}
      {readFailed && <p role="alert">The hub could not list people. Close this and try again.</p>}
      {people !== undefined && (
        <ul role="listbox" aria-label="People" style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: "16rem", overflowY: "auto" }}>
          {offered.map((person) => {
            const unpaired = person.hubUser === undefined;
            const selected = !unpaired && chosen === person.hubUser;
            const choose = () => { if (!unpaired) setChosen(person.hubUser); };
            return (
              <li key={person.id} role="option" aria-selected={selected} aria-disabled={unpaired ? "true" : undefined} tabIndex={unpaired ? -1 : 0}
                onClick={choose}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(); } }}
                style={{ padding: "var(--space-1)", cursor: unpaired ? "not-allowed" : "pointer", fontWeight: selected ? "bold" : undefined }}>
                {person.displayName}
                {/* Said in words, not by colour alone (UI-08). */}
                {unpaired && <span> (no hub account yet, can't be chosen)</span>}
                {selected && <span> (chosen)</span>}
              </li>
            );
          })}
        </ul>
      )}
      {refusal && (
        <div role="alert" data-testid="owner-problem">
          {refusal.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}
        </div>
      )}
      <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
        <button type="button" onClick={save} disabled={chosen === undefined || saving}>{saving ? "Saving" : "Save"}</button>
        <SecondaryButton label="Cancel" onClick={onClose} disabled={saving} />
      </div>
    </div>
  );
}
