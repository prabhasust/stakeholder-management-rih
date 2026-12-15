// F-026 T026 (FR-011, FR-016, FR-017; CR-F026-03): which function serves each accountability operation, and the one log
// line of each call. An operation with no door here answers "not built" (501) until its task adds one, so a half-built
// view never serves anything by accident.
// Each call writes one JSON line to the backend log with the operation, the outcome and the request id (also the
// correlation id), as F-021's door logging does. The line takes no title, name, record id, query or body, so none can
// get in; the request id is written only when it is a plain identifier.
import type {
  AccountabilityDoor, AccountabilityDoorCall, AccountabilityDoorOutcome, AccountabilityDoorServices, AccountabilityOperation,
} from "./accountability-door-call";
import { getAccountabilityBoardDoor, listAccountabilityItemsDoor, listAccountabilityOwnersDoor } from "./accountability-doors";

const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;

export type AccountabilityDoorLogWriter = (line: string) => void;

/** Standard output, as the commitment doors and the access diagnostics write. */
const writeToStandardOutput: AccountabilityDoorLogWriter = (line) => { process.stdout.write(`${line}\n`); };

/** The three doors of the contract: the list (T032), the owners (T042) and the board (T048). */
export const BUILT_ACCOUNTABILITY_DOORS: Partial<Record<AccountabilityOperation, AccountabilityDoor>> = {
  listAccountabilityItems: listAccountabilityItemsDoor,
  listAccountabilityOwners: listAccountabilityOwnersDoor,
  getAccountabilityBoard: getAccountabilityBoardDoor,
};

/** The door, logged. A throwing door is logged as `failed` and its error goes on, so the server answers as it would. */
function loggedDoor(operation: AccountabilityOperation, door: AccountabilityDoor, write: AccountabilityDoorLogWriter): AccountabilityDoor {
  return async (services, call) => {
    const requestId = PLAIN_IDENTIFIER.test(call.requestId) ? call.requestId : "invalid";
    const line = (outcome: string, problem?: string) => write(JSON.stringify({
      source: "accountability-door", operation, outcome, ...(problem === undefined ? {} : { problem }), requestId, correlationId: requestId,
    }));
    try {
      const served = await door(services, call);
      line(served.kind === "problem" ? "problem" : served.kind, served.kind === "problem" ? served.problem.kind : undefined);
      return served;
    } catch (error) {
      line("failed");
      throw error;
    }
  };
}

/** A server of these doors, every call logged. Tests may give their own doors and writer. */
export function createAccountabilityDoorServer(
  doors: Partial<Record<AccountabilityOperation, AccountabilityDoor>>,
  write: AccountabilityDoorLogWriter = writeToStandardOutput,
): (services: AccountabilityDoorServices, call: AccountabilityDoorCall) => Promise<AccountabilityDoorOutcome> {
  return (services, call) => {
    const { operation } = call.route;
    const door: AccountabilityDoor = doors[operation] ?? (async () => ({ kind: "not_built" }));
    return loggedDoor(operation, door, write)(services, call);
  };
}

export const serveAccountabilityDoor = createAccountabilityDoorServer(BUILT_ACCOUNTABILITY_DOORS);
