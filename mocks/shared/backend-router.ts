// Backend router for FR-029, FR-028 and SIM-MCK-13: a backend mock mounts its routes on the one mock server.
import type { IncomingMessage, ServerResponse } from "node:http";

export interface BackendRouteContext {
  runId: string;
  /** The path after the mount prefix, for example `/events/list`. */
  subPath: string;
}

export type BackendRouteHandler = (
  request: IncomingMessage,
  response: ServerResponse,
  context: BackendRouteContext,
) => Promise<void>;

/** How a backend wants a refused credential answered, so the reply matches that backend's own contract. */
export interface UnauthenticatedReply {
  contentType: string;
  body: unknown;
}

export interface BackendRegistration {
  handler: BackendRouteHandler;
  unauthenticatedReply?: UnauthenticatedReply;
}

export interface BackendRouteMatch extends BackendRegistration {
  subPath: string;
}

/** Holds one handler per mount prefix, such as `/siem`. The server checks the run and credential before it calls one. */
export class BackendRouter {
  private readonly backends = new Map<string, BackendRegistration>();

  public register(prefix: string, handler: BackendRouteHandler, unauthenticatedReply?: UnauthenticatedReply): void {
    if (!/^\/[a-z0-9-]+$/.test(prefix)) throw new Error("A backend prefix is one lower-case path segment");
    if (this.backends.has(prefix)) throw new Error(`Backend prefix already registered: ${prefix}`);
    this.backends.set(prefix, { handler, unauthenticatedReply });
  }

  /** Finds the backend for a path inside a run, or undefined when no backend owns it. */
  public match(pathInsideRun: string): BackendRouteMatch | undefined {
    for (const [prefix, backend] of this.backends) {
      if (pathInsideRun === prefix) return { ...backend, subPath: "/" };
      if (pathInsideRun.startsWith(`${prefix}/`)) return { ...backend, subPath: pathInsideRun.slice(prefix.length) };
    }
    return undefined;
  }
}
