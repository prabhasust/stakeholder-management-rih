// F-014 (FR-002, NFR-001; research R-07, R-08; data-model §4): the store reads of one register door call, all made as
// the signed-in user through F-006, so the store and the hub's own rule both decide every row.
// - Table reads go through F-006's `listRecords` and `readOne` (role step, store as the user, second check, masking,
//   access-log entry, failing closed). Reads of many ids use the store's `whereIn`, 100 ids a call (R-08).
// - The two hierarchy queries (`listAbove`, `listUnder`) are F-014's CON-08 additions. F-006 has no operation for
//   them, so the same steps are taken here: the role step, the call as the user, the second check with F-006's rule,
//   masking, and F-006's logging step for the rows returned.
// - The access settings are read once per door call and shared by every read of that call; the page size setting is
//   taken from the same read (ASSUMPTION, recorded in implementation-notes: one door call is one request, IA-12).
import type {
  CallContext, ChangeSetResult, ChangeSetWrite, ListQuery, OpenVersionState, PositionStateRequest, PositionStateResult, RegisterStorePort, StoredRecord,
} from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import { canSee, kindClassOf, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { listRecords, readOne, type ReadOptions } from "../access/access-reads";
import { createAccessRequest, failure, roleStep, userAccess, type AccessRequest } from "../access/access-request";
import { logReturnedRows, refuse } from "../access/access-logging-steps";
import type { AccessSettingsReader, SettingsListStore } from "../access/access-settings-reader";
import { factsOf, hiddenFieldsOf, masked, storeTableOf, withFactFields } from "../access/record-facts";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import type { BackendAccessServices } from "../api/me-access-route";
import type { OrganisationReader, OrganisationRow, ReadResult } from "./visible-organisation";

/** The store's largest page and the most values one `whereIn` takes. */
export const STORE_PAGE_SIZE = 100;
/** A read of "every row" stops here, so no door call can ask the store without end (T-13). */
const MAX_PAGES_PER_READ = 10;

const PAGE_SIZE_SETTING = "records.listPageSize";
/** An organisation id no record has: what `hierarchyAvailable` asks about. */
const NO_ORGANISATION = "00000000-0000-0000-0000-000000000000";
const DEFAULT_PAGE_SIZE = 25;

/** Rows read, and whether that was all of them (false when the read stopped at its page limit). */
export interface RowsRead {
  rows: StoredRecord[];
  complete: boolean;
}

/** What one door call reads with: F-006's request, and the store's settings failure when the settings read failed. */
export interface RegisterReader {
  request: AccessRequest;
  /** The store failure of the settings read, if it had one: the caller is told the store failed, not that access was refused. */
  settingsStoreFailure(): ConnectorFailureResult | undefined;
  /** The user's access, from the one settings read of this door call. */
  user(): Promise<UserAccess>;
  /** The page size the user's lists default to: `records.listPageSize`, or 25 (F-013 DEC-F013-08). */
  defaultPageSize(): Promise<number>;
  /** The text of one setting row, from the same settings read; undefined when there is no such row. */
  settingText(key: string): Promise<string | undefined>;
  /**
   * The same text for a caller that must tell "no such setting" from "the settings could not be read" (F-016's
   * interaction types): a failed read is returned as a failure, and a setting past the first page is asked for.
   */
  readSettingText(key: string): Promise<ReadResult<string | undefined>>;
  /** One read of the rows matching a query, following the store's pages up to the read limit. */
  listAll(table: TableName, query: ListQuery, maxPages?: number, options?: ReadOptions): Promise<ReadResult<RowsRead>>;
  /** The rows whose `field` is one of `values`, 100 values a call. */
  listIn(table: TableName, field: string, values: readonly string[], query?: ListQuery, options?: ReadOptions): Promise<ReadResult<StoredRecord[]>>;
  /** One record, or undefined when it is missing or the user may not open it. */
  readOne(table: TableName, id: string, fields: string[]): Promise<ReadResult<StoredRecord | undefined>>;
  /** The organisations above one that the user may open. */
  listAbove(id: string, fields: string[]): Promise<ReadResult<StoredRecord[]>>;
  /** The organisations under one that the user may open, up to `maxPages` pages of 100. */
  listUnder(id: string, fields: string[], maxPages: number): Promise<ReadResult<RowsRead>>;
  /**
   * Whether the store answers the hierarchy queries at all, found before any id of a request is read so that a door can
   * answer 503 for a visible, a hidden and an unknown id alike (FR-020, TS-24). It asks about an id no record has, so
   * it learns nothing about any record; outside simulated mode the connector refuses it without a request.
   */
  hierarchyAvailable(): Promise<boolean>;
  /**
   * F-014's change set (ADR-F014-02), as the signed-in user: 2 to 60 writes, all or none. The caller decides and logs
   * first (register-write-doors.ts); this only sends it. Unavailable when the store has no change sets.
   */
  applyChangeSet(writes: ChangeSetWrite[]): Promise<ConnectorResult<ChangeSetResult>>;
  /**
   * F-022: whether a version of this position is open, and whether the caller can see it, as the store's read action says (a
   * version the caller cannot see cannot be found by a read). Unavailable when the store has no position actions.
   */
  openVersionState(positionId: string): Promise<ConnectorResult<OpenVersionState>>;
  /**
   * F-022: one lifecycle change of a position (submit, approve, return, return to draft, discard, retire, name who decides), as the signed-in
   * user: the store judges it, writes every row it changes and its own access log entry together, or none. `ifMatch` is the row version
   * the user read (the version row's for a version change, the position row's for `retire` and naming who decides).
   */
  changePositionState(positionId: string, request: PositionStateRequest, ifMatch: string): Promise<ConnectorResult<PositionStateResult>>;
  /** F-022: an S&E Lead sets aside a Draft they cannot see (FR-034); nothing of the Draft is returned. */
  discardOpenDraft(positionId: string, version: string): Promise<ConnectorResult<{ discarded: true }>>;
}

export interface RegisterReadServices {
  access: BackendAccessServices;
  settingsReader: AccessSettingsReader;
  diagnostics: AccessDiagnostics;
}

const failed = (result: ConnectorFailureResult): { ok: false; failure: ConnectorFailureResult } => ({ ok: false, failure: result });

/** Each record once, in the order the store gave them: a store that repeats a row is not believed twice (CF-14). */
export function onceEach<Row extends { id: string }>(rows: readonly Row[]): Row[] {
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(row.id) && seen.add(row.id) !== undefined);
}

/**
 * Values in one `whereIn` call on a field that many rows may share. The store allows 100, but a reply with more rows than
 * a page carries the whole filter in its next-page address, which the store contract caps at 2,000 characters; 100 ids
 * would be about 4,500, 30 are about 1,650. 30 also takes one timeline page of 25 interactions in one read (NFR-PERF-10).
 */
const SHARED_VALUE_BATCH_SIZE = 30;

/** Splits values into groups the store's `whereIn` takes. */
function batchesOf(field: string, values: readonly string[]): string[][] {
  // A read by record id returns one row a value at most, so it fits one page and never has a next-page address.
  const batchSize = field === "id" ? STORE_PAGE_SIZE : SHARED_VALUE_BATCH_SIZE;
  const unique = [...new Set(values)];
  const batches: string[][] = [];
  for (let start = 0; start < unique.length; start += batchSize) batches.push(unique.slice(start, start + batchSize));
  return batches;
}

/**
 * The reader for one door call; undefined when the caller has no store token (the door then fails closed, 503).
 * The settings store call is made once and its reply shared, so every F-006 read of this call decides on the same
 * settings and the store is asked once for them.
 */
export function createRegisterReader(services: RegisterReadServices, claims: VerifiedClaims, requestId: string, registerStore?: RegisterStorePort): RegisterReader | undefined {
  const token = services.access.storeTokenFor(claims);
  if (token === undefined) return undefined;
  let settingsReply: ReturnType<SettingsListStore["listRecords"]> | undefined;
  let storeFailure: ConnectorFailureResult | undefined;
  const settingsReader: AccessSettingsReader = {
    read(store) {
      return services.settingsReader.read({
        listRecords: (...rest) => {
          settingsReply ??= store.listRecords(...rest).then((listed) => {
            if (listed.status === "failure") storeFailure = listed;
            return listed;
          });
          return settingsReply;
        },
      });
    },
  };
  const request = createAccessRequest(
    { ...services.access, settingsReader, diagnostics: services.diagnostics },
    { objectId: claims.oid, tokenGroups: claims.groups, requestId, signedInUser: { reference: claims.oid, token } },
  );
  const callContext: CallContext = {
    identity: { kind: "signed-in", reference: claims.oid }, userToken: token, requestContext: { requestIdentifier: requestId },
  };
  let userRead: Promise<UserAccess> | undefined;
  const user = () => (userRead ??= userAccess(request));

  /** F-006's steps for rows a hierarchy query returned: the second check, masking and the logging step. */
  async function checkedHierarchyRows(operation: string, rows: readonly StoredRecord[]): Promise<ReadResult<StoredRecord[]>> {
    const access = await user();
    const hidden = hiddenFieldsOf(access, "organisation");
    const kept: StoredRecord[] = [];
    for (const row of onceEach(rows)) {
      const facts = factsOf("organisation", row);
      if (canSee(access, facts.scope, facts.sensitivity)) kept.push(masked(row, hidden));
      else services.diagnostics.record("access.mismatch", requestId);
    }
    const notLogged = await logReturnedRows(request, { operation, action: "read", user: access, table: "organisation", rows: kept });
    return notLogged ? failed(notLogged) : { ok: true, value: kept };
  }

  /** The role step of a hierarchy query: a user who may not view business records is refused before the store. */
  async function hierarchyRefusal(operation: string): Promise<ConnectorFailureResult | undefined> {
    const access = await user();
    const storeTable = storeTableOf("organisation");
    const early = roleStep(access, "view", kindClassOf(storeTable));
    return early ? refuse(request, operation, "view", storeTable, early) : undefined;
  }

  const reader: RegisterReader = {
    request,
    settingsStoreFailure: () => storeFailure,
    user,
    async settingText(key) {
      await user();
      const listed = settingsReply === undefined ? undefined : await settingsReply;
      const text = listed?.status === "success" ? listed.value.records.find((row) => row.key === key)?.value : undefined;
      return typeof text === "string" ? text : undefined;
    },
    async defaultPageSize() {
      const text = await reader.settingText(PAGE_SIZE_SETTING);
      const size = text !== undefined && /^\d{1,3}$/.test(text) ? Number(text) : NaN;
      return size >= 1 && size <= STORE_PAGE_SIZE ? size : DEFAULT_PAGE_SIZE;
    },
    async readSettingText(key) {
      await user();
      let listed = settingsReply === undefined ? undefined : await settingsReply;
      const notInThatRead = listed?.status === "success" && listed.value.nextCursor !== undefined && !listed.value.records.some((row) => row.key === key);
      // More settings than one page, or a settings reader that did not ask the store: this one is asked for by itself.
      if (listed === undefined || notInThatRead) listed = await request.store.listRecords("setting", { where: { key }, fields: ["key", "value"], pageSize: 2 });
      if (listed.status === "failure") return failed(listed);
      const value = listed.value.records.find((row) => row.key === key)?.value;
      return { ok: true, value: typeof value === "string" ? value : undefined };
    },
    async listAll(table, query, maxPages = MAX_PAGES_PER_READ, options = {}) {
      await user();
      const rows: StoredRecord[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < maxPages; page += 1) {
        const listed = await listRecords(request, table, { ...query, pageSize: query.pageSize ?? STORE_PAGE_SIZE, cursor }, options);
        if (listed.status === "failure") return failed(listed);
        rows.push(...listed.value.records);
        cursor = listed.value.nextCursor;
        if (cursor === undefined) return { ok: true, value: { rows: onceEach(rows), complete: true } };
      }
      return { ok: true, value: { rows: onceEach(rows), complete: false } };
    },
    async listIn(table, field, values, query = {}, options = {}) {
      const rows: StoredRecord[] = [];
      for (const batch of batchesOf(field, values)) {
        const listed = await reader.listAll(table, { ...query, whereIn: { field, values: batch } }, undefined, options);
        if (!listed.ok) return listed;
        rows.push(...listed.value.rows);
      }
      return { ok: true, value: onceEach(rows) };
    },
    async readOne(table, id, fields) {
      await user();
      const read = await readOne(request, table, id, fields);
      // F-006 answers a record the user may not open as missing; both are "not there" to the register.
      if (read.status === "failure" && read.error.category === "not_found") return { ok: true, value: undefined };
      if (read.status === "failure") return failed(read);
      return { ok: true, value: read.value };
    },
    async hierarchyAvailable() {
      if (!registerStore) return false;
      const probe = await reader.listAbove(NO_ORGANISATION, ["name"]);
      return probe.ok || probe.failure.error.category !== "unavailable";
    },
    async listAbove(id, fields) {
      const refused = await hierarchyRefusal("list");
      if (refused) return failed(refused);
      if (!registerStore) return failed(failure("listAbove", "unavailable"));
      const above = await registerStore.listAbove(callContext, "organisation", id, withFactFields("organisation", fields));
      if (above.status === "failure") return failed(above);
      return checkedHierarchyRows("list", above.value.records);
    },
    async listUnder(id, fields, maxPages) {
      const refused = await hierarchyRefusal("list");
      if (refused) return failed(refused);
      if (!registerStore) return failed(failure("listUnder", "unavailable"));
      const rows: StoredRecord[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < maxPages; page += 1) {
        const under = await registerStore.listUnder(callContext, "organisation", id, { fields: withFactFields("organisation", fields), pageSize: STORE_PAGE_SIZE, cursor });
        if (under.status === "failure") return failed(under);
        const checked = await checkedHierarchyRows("list", under.value.records);
        if (!checked.ok) return checked;
        rows.push(...checked.value);
        cursor = under.value.nextCursor;
        if (cursor === undefined) return { ok: true, value: { rows: onceEach(rows), complete: true } };
      }
      return { ok: true, value: { rows: onceEach(rows), complete: false } };
    },
    async applyChangeSet(writes) {
      if (!registerStore) return failure("applyChangeSet", "unavailable");
      return registerStore.applyChangeSet(callContext, writes);
    },
    async openVersionState(positionId) {
      const positions = services.access.positionStore;
      if (!positions) return failure("openVersionState", "unavailable");
      return positions.openVersionState(callContext, positionId, { requestId });
    },
    async changePositionState(positionId, request, ifMatch) {
      const positions = services.access.positionStore;
      if (!positions) return failure("changePositionState", "unavailable");
      return positions.changePositionState(callContext, positionId, request, ifMatch, { requestId });
    },
    async discardOpenDraft(positionId, version) {
      const positions = services.access.positionStore;
      if (!positions) return failure("discardOpenDraft", "unavailable");
      return positions.discardOpenDraft(callContext, positionId, version, { requestId });
    },
  };
  return reader;
}

const ORGANISATION_REF_FIELDS = ["name", "parentOrganisation", "state"];

/** An organisation row as visible-organisation.ts reads it. */
export function organisationRowOf(row: StoredRecord): OrganisationRow {
  return {
    id: row.id,
    name: typeof row.name === "string" ? row.name : "",
    parentOrganisation: typeof row.parentOrganisation === "string" ? row.parentOrganisation : null,
  };
}

/**
 * visible-organisation.ts's reader over this door call. Organisations already read in a batch (`known`) are answered
 * from it, with no store call: an id in `checked` but not in `known` was asked for and not returned, so the user may
 * not open it or it does not exist.
 */
export function organisationReaderOf(reader: RegisterReader, known: Map<string, OrganisationRow>, checked: Set<string>): OrganisationReader {
  return {
    async readOrganisation(id) {
      if (known.has(id)) return { ok: true, value: known.get(id) };
      if (checked.has(id)) return { ok: true, value: undefined };
      const read = await reader.readOne("organisation", id, ORGANISATION_REF_FIELDS);
      if (!read.ok) return read;
      checked.add(id);
      if (read.value !== undefined) known.set(id, organisationRowOf(read.value));
      return { ok: true, value: read.value === undefined ? undefined : organisationRowOf(read.value) };
    },
    async listAbove(id) {
      const above = await reader.listAbove(id, ORGANISATION_REF_FIELDS);
      if (!above.ok) return above;
      const rows = above.value.map(organisationRowOf);
      for (const row of rows) known.set(row.id, row);
      return { ok: true, value: rows };
    },
  };
}

/** Reads a batch of organisations by id into `known`, marking every id asked as `checked`. */
export async function readOrganisationsInto(
  reader: RegisterReader, ids: readonly string[], known: Map<string, OrganisationRow>, checked: Set<string>,
): Promise<ReadResult<void>> {
  const wanted = [...new Set(ids)].filter((id) => !checked.has(id));
  if (wanted.length === 0) return { ok: true, value: undefined };
  const read = await reader.listIn("organisation", "id", wanted, { fields: ORGANISATION_REF_FIELDS, includeArchived: true });
  if (!read.ok) return read;
  for (const row of read.value) known.set(row.id, organisationRowOf(row));
  for (const id of wanted) checked.add(id);
  return { ok: true, value: undefined };
}
