// The audit and labels mock's copy of the access rule (FR-036, FR-021, SIM-MCK-16, D-LBL).
// An audit record goes only to a persona named in its `permittedViewers`; a document's labels are read or changed only by a
// persona named in the document's `permittedViewers`, and any other persona is told "not found", as Graph tells a user who
// may not see a file. An item that names nobody goes to nobody, so a missing list fails closed.
// This is a copy for early warning. It is not evidence that the real rule holds (NFR-INT-11).
import { filterByPermittedViewers, type ItemWithViewers } from "../shared/persona";

/** The items this persona may see, in their original order. */
export function visibleTo<T extends ItemWithViewers>(items: readonly T[], personaId: string): T[] {
  return filterByPermittedViewers(items, personaId);
}

/** True when this persona may see the item. */
export function mayBeSeenBy(item: ItemWithViewers, personaId: string): boolean {
  return item.permittedViewers?.includes(personaId) === true;
}
