// GET /api/v1/saas/health: whether the product can be reached, and what stops working when it cannot (FR-014). The
// state is in the body, so a product that is down is still a 200. Showing it on a screen is F-047.
import type { SaasHealth } from "../../../../packages/saas-domain/ports";
import type { ProblemKind } from "../api/problem";
import { refusalOfNonAdministrator, type AdministratorCheck, type SaasCaller } from "./administrator-only";
import type { SaasBackendServices } from "./settings";

export type HealthOutcome =
  | { kind: "reply"; body: SaasHealth }
  | { kind: "problem"; problem: ProblemKind };

export async function readSaasHealth(
  check: AdministratorCheck, saas: SaasBackendServices, caller: SaasCaller,
): Promise<HealthOutcome> {
  const refused = await refusalOfNonAdministrator(check, caller, "read");
  if (refused) return { kind: "problem", problem: refused };
  const context = { requestContext: { requestIdentifier: caller.requestId }, actingAs: "service" as const };
  const { state, mode, affectedFunctions } = await saas.product.health(context);
  return { kind: "reply", body: { state, mode, affectedFunctions } };
}
