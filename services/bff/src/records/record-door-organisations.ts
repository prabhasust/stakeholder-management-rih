// F-014 CR-F014-05 part A (FR-001, FR-020; FS-ACC-03, FS-ACC-04): the organisation a record door shows for a reference.
// F-013's three read doors return a field's stored value. For the two fields that hold an organisation (an
// organisation's `parentOrganisation`, a person's `organisation`) the stored id may name a level the user may not open,
// and showing it would tell them that level exists. So each such value is replaced by the organisation itself when the
// user may open it, else the nearest one above it that they may open, else null (the register's one rule,
// register/visible-organisation.ts). The field is never added to `maskedFields`: a null here is "nothing to show", not
// a hidden field, and the same value a user would see on a copy of the hierarchy with that level removed.
import type { VerifiedClaims } from "../auth/token-verifier";
import type { TableName } from "../../../../packages/canonical-model/types";
import { createRegisterReader, organisationReaderOf, type RegisterReadServices } from "../register/register-reads";
import { nearestVisible, type ReadResult } from "../register/visible-organisation";

/** The field of each table that holds an organisation reference. */
const REFERENCE_FIELD: Partial<Record<TableName, string>> = { organisation: "parentOrganisation", person: "organisation" };

/** The part of a record view this module changes. */
export interface ViewWithFields {
  fields: Record<string, string | number | boolean | null>;
}

/**
 * Replaces the organisation reference of each view, in place, as the signed-in user. Nothing is done for a table with no
 * such field or a request that did not ask for it. A store failure is returned so the door can answer it.
 */
export async function showVisibleOrganisations(
  services: RegisterReadServices, claims: VerifiedClaims, requestId: string, table: TableName, views: readonly ViewWithFields[],
): Promise<ReadResult<void>> {
  const field = REFERENCE_FIELD[table];
  if (field === undefined) return { ok: true, value: undefined };
  const stored = [...new Set(views.map((view) => view.fields[field]).filter((value): value is string => typeof value === "string"))];
  if (stored.length === 0) return { ok: true, value: undefined };

  // Without a reader (no store token) nothing can be shown: every reference is null, never the stored id.
  const reader = createRegisterReader(services, claims, requestId, services.access.registerStore);
  const organisations = reader === undefined ? undefined : organisationReaderOf(reader, new Map(), new Set());
  const shown = new Map<string, string | null>();
  for (const id of stored) {
    if (organisations === undefined) { shown.set(id, null); continue; }
    const visible = await nearestVisible(organisations, id);
    if (!visible.ok) return visible;
    shown.set(id, visible.value?.id ?? null);
  }
  for (const view of views) {
    const value = view.fields[field];
    if (typeof value === "string") view.fields[field] = shown.get(value) ?? null;
  }
  return { ok: true, value: undefined };
}
