// The audit record of elevations in Dataverse, through CON-08 (T105; FR-008, NFR-DAT-02).
// Like the port, this adapter can add and read and nothing else: it has no update and no delete. The store
// refuses both as well (RS-14 in the mock, the security role in the real store), so the rule holds twice.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type {
  ElevationRecordStore,
  ElevationRequestRecord,
  ElevationStepRecord,
  SensitivityLevel,
} from "../../../../packages/security-domain/src/ports";
import { createdOrAlreadyThere, findOne, listAll, type DataverseAdapterDependencies } from "./dataverse-store-call";

const REQUEST_FIELDS = ["requestId", "requesterId", "role", "scopesOpened", "levelsOpened", "reason", "requestedMinutes", "submittedAt"];
const STEP_FIELDS = ["stepId", "requestId", "step", "at", "actorId", "detailCode", "toolRequestId", "toolDecidedAt"];

// The store holds a list as text, so a scope list and a level list are written as JSON and read back the same way.
function requestFromRow(row: StoredRecord): ElevationRequestRecord {
  return {
    requestId: row.requestId as string,
    requesterId: row.requesterId as string,
    role: row.role as string,
    scopesOpened: JSON.parse((row.scopesOpened as string | undefined) ?? "[]") as string[],
    levelsOpened: JSON.parse((row.levelsOpened as string | undefined) ?? "[]") as SensitivityLevel[],
    reason: row.reason as string,
    requestedMinutes: row.requestedMinutes as number,
    submittedAt: row.submittedAt as string,
  };
}

function stepFromRow(row: StoredRecord): ElevationStepRecord {
  const step: ElevationStepRecord = {
    stepId: row.stepId as string,
    requestId: row.requestId as string,
    step: row.step as ElevationStepRecord["step"],
    at: row.at as string,
    actorId: row.actorId as string,
    detailCode: (row.detailCode as string | undefined) ?? null,
  };
  if (row.toolRequestId !== undefined && row.toolRequestId !== null) step.toolRequestId = row.toolRequestId as string;
  if (row.toolDecidedAt !== undefined && row.toolDecidedAt !== null) step.toolDecidedAt = row.toolDecidedAt as string;
  return step;
}

export function createDataverseElevationRecordStore(deps: DataverseAdapterDependencies): ElevationRecordStore {
  const findRequestRow = (requestId: string) => findOne(deps, "elevation-request", { requestId }, REQUEST_FIELDS);

  return {
    async appendRequest(record) {
      // The caller picks `requestId`; the store picks its own row id, so a repeat is found by looking first.
      if (await findRequestRow(record.requestId)) throw new Error("This request is already stored");
      // The store's alternate key on `requestId` refuses the second of two writers who both looked first.
      const created = createdOrAlreadyThere(await deps.port.createRecord(deps.callContext(), "elevation-request", {
        requestId: record.requestId,
        requesterId: record.requesterId,
        role: record.role,
        scopesOpened: JSON.stringify(record.scopesOpened),
        levelsOpened: JSON.stringify(record.levelsOpened),
        reason: record.reason,
        requestedMinutes: record.requestedMinutes,
        submittedAt: record.submittedAt,
      }));
      if (!created) throw new Error("This request is already stored");
    },

    async appendStep(record) {
      if (!(await findRequestRow(record.requestId))) throw new Error("A step needs a stored request");
      if (await findOne(deps, "elevation-step", { stepId: record.stepId }, STEP_FIELDS)) throw new Error("This step is already stored");
      const fields: Record<string, unknown> = {
        stepId: record.stepId, requestId: record.requestId, step: record.step, at: record.at, actorId: record.actorId,
      };
      // An empty value is left out, so the store holds no placeholder text.
      if (record.detailCode !== null) fields.detailCode = record.detailCode;
      if (record.toolRequestId !== undefined) fields.toolRequestId = record.toolRequestId;
      if (record.toolDecidedAt !== undefined) fields.toolDecidedAt = record.toolDecidedAt;
      if (!createdOrAlreadyThere(await deps.port.createRecord(deps.callContext(), "elevation-step", fields))) throw new Error("This step is already stored");
    },

    async readRequest(requestId) {
      const row = await findRequestRow(requestId);
      return row === undefined ? undefined : requestFromRow(row);
    },

    async readSteps(requestId) {
      return (await listAll(deps, "elevation-step", { requestId }, STEP_FIELDS)).map(stepFromRow);
    },

    async listRequests() {
      return (await listAll(deps, "elevation-request", {}, REQUEST_FIELDS)).map(requestFromRow);
    },
  };
}
