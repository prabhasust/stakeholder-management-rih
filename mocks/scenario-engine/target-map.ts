// Where each event goes in each target profile (FR-006, FR-011, research R7). The scenario file never names a target:
// the profile is chosen when the run starts.
import { resolveAction, targetFor } from "./event-catalogue";
import { findUserAction } from "./user-actions";
import type { ConnectorGrant } from "./run-controller";
import type { ScenarioStep, TargetProfile } from "./types";

export type Route =
  | { kind: "intake"; systemId: string }
  | { kind: "tick" }
  | { kind: "probe" }
  | { kind: "mock-fault"; systemId: string }
  | { kind: "proxy-fault" }
  | { kind: "direct-call" }
  | { kind: "hub" };

export function routeFor(step: ScenarioStep, profile: TargetProfile): Route {
  const action = resolveAction(step.event, step.action);
  const systemId = targetFor(step.event, action, profile, { system: step.system });
  if (step.event === "tick") return { kind: "tick" };
  if (step.event === "probe.attempt") return { kind: "probe" };
  if (step.event === "fault.set") return step.system === "direct-call-proxy" ? { kind: "proxy-fault" } : { kind: "mock-fault", systemId };
  const userAction = step.event === "user.action" ? findUserAction(action) : undefined;
  // F-018 (CR-F018-06): an action with hub calls goes to the hub's backend, not through the fault proxy.
  if (userAction?.hubCalls) return { kind: "hub" };
  if (userAction?.route === "proxy") return { kind: "direct-call" };
  return { kind: "intake", systemId };
}

/** The seed a mock run for this system is created from: `SYS-002` is `sys-002`; the test-only target has its own. */
export function seedForSystem(systemId: string): string {
  return systemId === "test-only-target" ? "sim-test-only-target" : systemId.toLowerCase();
}

/** What runs when a `tick` names a job. The grants are credentials: a trigger never logs or returns them. */
export type JobTrigger = (simulatedTime?: Date, grants?: readonly ConnectorGrant[]) => void;

/** Scheduled jobs a `tick` can trigger. A feature that owns a job registers it; an unregistered job is "target not present". */
export class JobTriggerRegistry {
  private readonly jobs = new Map<string, JobTrigger>();

  /**
   * F-009 (R-08): a trigger may take the tick step's simulated time, so a job that runs on the hub clock (the
   * directory pick-up) runs at the scenario's time. F-045 (CR-F045-06): it may also take the run's connector grants, so a job
   * reads the mocks this run made. Triggers that ignore either are unchanged.
   */
  public register(job: string, trigger: JobTrigger = () => undefined): void {
    this.jobs.set(job, trigger);
  }

  public has(job: string): boolean {
    return this.jobs.has(job);
  }

  /** Runs the job; false when nothing registered it. */
  public trigger(job: string, simulatedTime?: Date, grants?: readonly ConnectorGrant[]): boolean {
    const trigger = this.jobs.get(job);
    if (!trigger) return false;
    trigger(simulatedTime, grants);
    return true;
  }
}

/** The registry the `local` profile uses; F-012 registers the background service's jobs here. */
export const sharedJobTriggers = new JobTriggerRegistry();
