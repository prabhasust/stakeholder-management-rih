// The own loopback listener of a public-source mock (ADR-F037-01): plain HTTP on 127.0.0.1, one call at a time goes
//   read the request -> find the run its token was issued on -> the mock's `answer` -> log it -> send the reply.
// A token is accepted only when it was issued on a run of this mock's seed (`findRunByCredential` finds issued
// credentials only, so a run's own control credential is refused too). F-002's shared router is not used or changed.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { MockRun, MockRunManager } from "./run-manager";
import {
  namesOf, originOfPersona, problemReply, receiveRequest, sendSourceReply, SourceRequestLog,
  type SourceLogEntry, type SourceReply, type SourceRequest,
} from "./public-source-http";

export interface SourceCaller {
  run: MockRun;
  personaId: string;
}

export interface SourceListenerOptions {
  manager: MockRunManager;
  /** Only a credential issued on a run of this seed is accepted. */
  seedName: string;
  maxBodyBytes: number;
  /** The log of one run, which lives in the run's state. */
  logOf(runId: string): SourceRequestLog | undefined;
  /** Hides what a log must not show (the portal writes a receipt identifier as `{receiptId}`, DEC-F037-16). */
  pathForLog?(path: string): string;
  /** The mock's rules, for a request whose token belongs to one of its runs. */
  answer(request: SourceRequest, caller: SourceCaller): Promise<SourceReply>;
}

export interface ListeningSource {
  /** `http://127.0.0.1:<port>`. */
  url: string;
  close(): Promise<void>;
}

export interface SourceListener {
  listen(port: number): Promise<ListeningSource>;
  /** Requests no run could be found for (all refused with 401), since the mock started. */
  unattributedRequests(): SourceLogEntry[];
}

export function createSourceListener(options: SourceListenerOptions): SourceListener {
  const unattributed = new SourceRequestLog();
  const pathForLog = options.pathForLog ?? ((path: string) => path);

  const server = createServer((incoming, outgoing) => {
    void (async () => {
      const request = await receiveRequest(incoming, options.maxBodyBytes);
      const found = request.token ? options.manager.findRunByCredential(request.token) : undefined;
      const caller = found && found.run.seedName === options.seedName ? { run: found.run, personaId: found.personaId } : undefined;

      let reply: SourceReply;
      try {
        reply = caller
          ? await options.answer(request, caller)
          : problemReply(401, "unauthorised", "The mock token was refused", request.requestIdentifier);
      } catch {
        // The error text is dropped on purpose: it could carry item content.
        reply = problemReply(500, "mock_error", "The mock could not answer", request.requestIdentifier);
      }

      const entry = {
        requestIdentifier: request.requestIdentifier,
        method: request.method,
        path: pathForLog(request.path),
        ...namesOf(request),
        persona: caller?.personaId ?? "none",
        status: reply.status,
        origin: originOfPersona(caller?.personaId),
      };
      (caller ? options.logOf(caller.run.runId) : unattributed)?.record(entry);
      sendSourceReply(outgoing, reply);
    })().catch(() => outgoing.destroy());
  });

  return {
    unattributedRequests: () => unattributed.list(),
    listen: (port) => new Promise<ListeningSource>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", () => {
        const { port: boundPort } = server.address() as AddressInfo;
        resolve({
          url: `http://127.0.0.1:${boundPort}`,
          close: () => new Promise<void>((done) => {
            server.closeAllConnections();
            server.close(() => done());
          }),
        });
      });
    }),
  };
}
