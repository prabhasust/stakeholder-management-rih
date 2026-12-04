// The privileged access mock's engine intake for SYS-012 `pam.request` (F-009 T053; FR-019 item 10, FR-029; F-043's
// `pam.request` event, unchanged). A scenario plays what a person does in the client's tool:
//   - `request`: the administrator asks for an elevation (reason and minutes from the step);
//   - `approve` / `refuse`: the approver answers the request an earlier step made (`references.request`).
// Each acts on the run's state through the same methods the HTTP routes use, at the step's simulated time, so the
// approval rules, `removal_fails` and the support-group bridge (state.ts) behave as they do for a request made over
// HTTP. Anything the mock cannot match is refused with a short reason the run report shows, and changes nothing.
import type { EngineEvent } from "../shared/engine-event";
import type { EngineIntakeRegistry, IntakeReply } from "../shared/engine-intake-registry";
import type { PamState } from "./state";

export const PAM_SYSTEM_ID = "SYS-012";
// The F-043 `pam.request` step carries no role; the tool holds a request under some role, so the engine's has this one.
const ENGINE_ROLE = "engine-played-request";

const refused = (reason: string): IntakeReply => ({ outcome: "refused", reason });
const personIn = (event: EngineEvent, role: "user" | "approver") => event.people.find((person) => person.role === role)?.personId;

/** The tool id a request made by an engine step gets: the step's request id is its idempotency key (state.ts `create`). */
const toolIdOf = (requestIdentifier: string) => `pam-${requestIdentifier}`.slice(0, 64);

export function registerPamIntake(registry: EngineIntakeRegistry, stateFor: (runId: string) => PamState): void {
  registry.register(PAM_SYSTEM_ID, "pam.request", (event, context) => {
    const state = stateFor(context.runId);
    const now = new Date(event.simulatedTime);
    state.advance(now);

    if ((event.action ?? "request") === "request") {
      const user = personIn(event, "user");
      const minutes = Number(event.details?.minutes);
      const reason = event.details?.reason;
      if (!user || !Number.isInteger(minutes) || typeof reason !== "string") return refused("request-incomplete");
      state.create({ user, role: ENGINE_ROLE, reason, minutes }, event.requestIdentifier, now);
      return { outcome: "accepted" };
    }

    const approver = personIn(event, "approver");
    const stored = event.references?.request === undefined ? undefined : state.find(toolIdOf(event.references.request));
    if (!approver || !stored) return refused("no-such-request");
    const decision = event.action === "approve" ? state.approve(stored, approver, now) : state.deny(stored, approver, now);
    // `dropped`: the tool acknowledged an approval that never takes effect (`approval_never_arrives`), as over HTTP.
    if (decision.kind === "approved" || decision.kind === "denied" || decision.kind === "dropped") return { outcome: "accepted" };
    return refused(decision.kind === "refused" ? decision.refusal : decision.kind);
  });
}
