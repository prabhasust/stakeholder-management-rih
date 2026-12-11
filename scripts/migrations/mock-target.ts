// F-034 T022: the records mock as a migration target. An agent runs the migration only here (`--target mock`). It starts the
// records mock on a loopback port with CON-08 in front of it, then takes away the rows an existing environment does not have
// before F-034: the interaction type rows, the rating rows and the 14 new setting rows, and the other rows only the new
// tables hold (usage marks, AI suggestions, measure results). The rows to take away are the ones the pack's own
// pre-migration seed (`data/synthetic/generated/pre-migration-sys-006.json`) leaves out of the full seed.
// Test material and a development aid: nothing here runs in a sandbox or a client environment.
import { readFileSync } from "node:fs";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createServiceCallContext, type CallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { createRecordStoreMock } from "../../mocks/record-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import type { MigrationTarget } from "./f034-existing-environment";

const FULL_SEED = "data/synthetic/seeds/sys-006.json";
const PRE_MIGRATION_SEED = "data/synthetic/generated/pre-migration-sys-006.json";

type SeedRecord = { itemId: string; mockSeedForm: Record<string, unknown> };
const readSeed = (path: string): SeedRecord[] => (JSON.parse(readFileSync(path, "utf8")) as { records: SeedRecord[] }).records;

/** The id column of the rows only the new tables and settings add: `srih_<table>id`. */
const ID_COLUMN = /^srih_(setting|interactiontype|ratingvalue|weeklyactivity|aisuggestion|measureresult)id$/;

/** Every row the full seed has and the pre-migration seed does not: the entity set and the row id. */
function rowsAddedByTheMigration(): Array<{ entitySet: string; id: string }> {
  const before = new Set(readSeed(PRE_MIGRATION_SEED).map((record) => record.itemId));
  return readSeed(FULL_SEED).filter((record) => !before.has(record.itemId)).flatMap((record) => {
    const idColumn = Object.keys(record.mockSeedForm).find((column) => ID_COLUMN.test(column));
    return idColumn === undefined ? [] : [{ entitySet: String(record.mockSeedForm["@srih.entitySet"]), id: String(record.mockSeedForm[idColumn]) }];
  });
}

export interface MigrationMock {
  target: MigrationTarget;
  /** The names of the connector operations made since this list was last emptied (the connector's own diagnostics). */
  operations: string[];
  readRows(entitySet: string): Array<Record<string, unknown>>;
  removeRow(entitySet: string, id: string): void;
  /** Puts the run back to the seed and takes away what an environment before F-034 does not have. */
  resetToPreMigration(): void;
  /** The 14 new setting rows as the full seed holds them, to compare with the script's defaults. */
  fullSeedSettings(): Array<[string, string]>;
  /** Sets one setting row's text as the hub administrator, leaving no trace in `operations`. */
  setSettingValue(key: string, value: string): Promise<void>;
  close(): Promise<void>;
}

export async function startMigrationMock(): Promise<MigrationMock> {
  const manager = new MockRunManager();
  const mock = createRecordStoreMock({ manager });
  const run = mock.createRun("SEED-USER-004");
  const listening = await mock.listen(0);
  const operations: string[] = [];
  const connector = new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: listening.url, caCertificatePem: listening.certificatePem,
    onDiagnostic: (diagnostic) => { operations.push(diagnostic.operation); },
  });
  const administrator = seededUsers().find((user) => user.roles.includes("hub_administrator"));
  if (administrator === undefined) throw new Error("The seed has no hub administrator to run the migration as.");
  const admin: CallContext = { identity: { kind: "signed-in", reference: administrator.hubUserId }, userToken: run.tokens[administrator.hubUserId], requestContext: createRequestContext() };
  const service = createServiceCallContext("backend-service", run.serviceToken, createRequestContext());
  const added = rowsAddedByTheMigration();  const resetToPreMigration = () => {
    mock.resetRun(run.runId);
    for (const { entitySet, id } of added) mock.removeRow(run.runId, entitySet, id);
  };
  resetToPreMigration();
  return {
    target: { connector, admin, service }, operations,
    readRows: (entitySet) => mock.readRows(run.runId, entitySet),
    removeRow: (entitySet, id) => { mock.removeRow(run.runId, entitySet, id); },
    resetToPreMigration,
    fullSeedSettings: () => readSeed(FULL_SEED)
      .filter((record) => /^(notification|measure)\./.test(String(record.mockSeedForm.srih_key)))
      .map((record): [string, string] => [String(record.mockSeedForm.srih_key), String(record.mockSeedForm.srih_value)]),
    async setSettingValue(key, value) {
      const row = mock.readRows(run.runId, "srih_settings").find((candidate) => candidate.srih_key === key);
      if (row === undefined) throw new Error(`The mock has no setting ${key}.`);
      const id = String(row.srih_settingid);
      const version = mock.readVersion(run.runId, "srih_settings", id)!;
      const before = operations.length;
      const result = await connector.updateRecord(admin, "setting", id, version, { value });
      operations.length = before;
      if (result.status !== "success") throw new Error(`The mock refused the setting ${key}.`);
    },
    close: () => listening.close(),
  };
}
