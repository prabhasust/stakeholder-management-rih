// The choices of the register's create forms (F-014 UI-04; FR-007, FR-026): the organisations the user may open (the
// organisation picker and the parent picker list nothing else, since the list door returns only those), and the
// active values of a reference list (a retired value is not offered for a new choice). Each is read through the
// register's own doors, page by page, up to a fixed limit, so a very long list never loads without end.
import { useEffect, useState } from "react";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import type { Choice } from "../../shared/theme-components/form-fields";
import type { ReferenceList } from "./register-client";
import { useRegisterClient } from "./register-session";

/** A choice from a reference list; a role also says which people it is for (F-016 FR-015). */
export type ReferenceChoice = Choice & { side?: "stakeholder" | "client" };

export type ChoicesState =
  | { status: "loading" }
  | { status: "ready"; choices: ReferenceChoice[] }
  | { status: "failed"; kind: ProblemKind };

/** At most 20 pages of 100: 2,000 choices. */
const MAX_PAGES = 20;
const PAGE_SIZE = 100;

/** Reads every page of a list, one after another, and keeps the latest result while the component is shown. */
function useAllPages(key: string, readPage: (cursor: string | undefined) => Promise<{ choices: Choice[]; nextCursor?: string }>): ChoicesState {
  const [state, setState] = useState<ChoicesState>({ status: "loading" });
  useEffect(() => {
    let current = true;
    // A second read ("Try again") shows loading, not the earlier failure.
    setState({ status: "loading" });
    (async () => {
      const choices: Choice[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const read = await readPage(cursor);
        choices.push(...read.choices);
        cursor = read.nextCursor;
        if (cursor === undefined) break;
      }
      if (current) setState({ status: "ready", choices: choices.sort((first, second) => first.label.localeCompare(second.label)) });
    })().catch((error: unknown) => {
      if (current) setState({ status: "failed", kind: error instanceof RecordsProblem ? error.kind : "unavailable" });
    });
    return () => { current = false; };
    // Only the key: it names what is read. The reader is made anew on each render and is no reason to read again.
  }, [key]);
  return state;
}

/** The organisations the user may open, by name. */
export function useOrganisationChoices(): ChoicesState {
  const client = useRegisterClient();
  return useAllPages("organisations", async (cursor) => {
    const page = await client.listStakeholders({ kind: "organisation", pageSize: PAGE_SIZE, cursor });
    return { choices: page.cards.map((card) => ({ value: card.id, label: card.displayName })), nextCursor: page.nextCursor };
  });
}

/** The active values of one reference list, by name. A new `attempt` number reads the list again. */
export function useReferenceChoices(list: ReferenceList, attempt = 0): ChoicesState {
  const client = useRegisterClient();
  return useAllPages(`reference:${list}:${attempt}`, async (cursor) => {
    const page = await client.listReferenceValues(list, { pageSize: PAGE_SIZE, cursor });
    return { choices: page.values.filter((value) => value.active).map((value) => ({ value: value.id, label: value.name, side: value.side })), nextCursor: page.nextCursor };
  });
}
