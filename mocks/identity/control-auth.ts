// The F-002 mock-control credential check used by the two test-control operations (SIM-MCK-04, threat T-24).
import type { MockRunManager } from "../shared/run-manager";
import type { RequestContext } from "./request-context";

/**
 * 401 when the credential is missing or is not a mock credential; 403 when it is a mock credential of another run.
 * Returns true only for this run's credential.
 */
export function authoriseControl(context: RequestContext, manager: MockRunManager): boolean {
  const credential = context.bearerToken();
  if (!credential || !credential.startsWith("MOCK-TOKEN-")) {
    context.controlError(401, "unauthorised");
    return false;
  }
  if (!manager.isCredentialAccepted(context.runId, credential)) {
    context.controlError(403, "forbidden");
    return false;
  }
  return true;
}
