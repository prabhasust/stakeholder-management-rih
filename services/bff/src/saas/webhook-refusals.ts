// How a refused delivery is reported (FR-009; data-model §5.3, threat EP-01): one log line and one `access.denied`
// event, neither with anything from the body. A flood of throttled calls is counted into one event a minute for each
// address, so it cannot bury the security tools.
import { randomUUID } from "node:crypto";
import type { Clock, SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { createOutboxSecurityEventSender } from "../access/security-event-outbox-sender";
import { sendAccessEvents } from "../access/security-events";
import type { AuthLog, AuthLogEntry, LogReason } from "../logging/auth-log";

const FLOOD_WINDOW_MILLISECONDS = 60_000;

export interface WebhookReporting {
  authLog: AuthLog;
  mode: AuthLogEntry["mode"];
  securityEvents: SecurityEventOutbox;
  clock: Clock;
}

export function createWebhookRefusals(reporting: WebhookReporting) {
  const eventDependencies = {
    sender: createOutboxSecurityEventSender(reporting.securityEvents, reporting.clock),
    clock: reporting.clock,
    writeDiagnostic: (line: string) => process.stdout.write(`${line}\n`),
  };
  /** Per address, the throttled calls not yet in an event. An entry lasts one window. */
  const floods = new Map<string, { uncounted: number; requestId: string; timer: NodeJS.Timeout }>();

  function writeLine(reason: LogReason, requestId: string): void {
    reporting.authLog.write({ eventType: "request.refused", outcome: "refused", reason, requestId, mode: reporting.mode });
  }

  function sendEvent(requestId: string, calls: number): Promise<void> {
    const logEntryId = randomUUID();
    return sendAccessEvents(eventDependencies, {
      logEntryId, partNumber: 1, actingUser: "unknown", action: "read", outcome: "refused", recordCount: calls,
      door: "webhook-entry-point", requestId, target: { kind: "refused", table: "saas_webhook_delivery", id: logEntryId },
    });
  }

  async function endFlood(address: string): Promise<void> {
    const flood = floods.get(address);
    if (!flood) return;
    floods.delete(address);
    clearTimeout(flood.timer);
    if (flood.uncounted > 0) await sendEvent(flood.requestId, flood.uncounted);
  }

  return {
    async refused(reason: LogReason, requestId: string): Promise<void> {
      writeLine(reason, requestId);
      await sendEvent(requestId, 1);
    },
    /** The first throttled call of a window is reported at once; the rest are counted and reported when it ends. */
    async throttled(address: string, requestId: string): Promise<void> {
      writeLine("throttled", requestId);
      const flood = floods.get(address);
      if (flood) {
        flood.uncounted += 1;
        return;
      }
      const timer = setTimeout(() => void endFlood(address), FLOOD_WINDOW_MILLISECONDS);
      timer.unref();
      floods.set(address, { uncounted: 0, requestId, timer });
      await sendEvent(requestId, 1);
    },
    /** Reports what is still counted, when the server stops. */
    async flush(): Promise<void> {
      await Promise.all([...floods.keys()].map(endFlood));
    },
  };
}
