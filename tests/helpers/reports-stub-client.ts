// F-027 T059: a stand-in for the reporting service's HTTPS client, so retry, breaker and limit can be tested without
// waiting for a real service. It answers every call with the next response it was told to give, and counts the calls.
import { createReportsConnector } from "../../connectors/reports";
import type { PowerBiClient, PowerBiResponse } from "../../connectors/reports/powerbi-client";
import type { ReportsUserCaller } from "../../connectors/reports/port";

export const reply = (status: number, body = "", headers: Record<string, string> = {}): PowerBiResponse => ({ kind: "reply", status, headers, body });
export const NO_ROWS = reply(200, JSON.stringify({ results: [{ tables: [{ rows: [] }] }] }));
export const TIMED_OUT: PowerBiResponse = { kind: "timeout" };
export const REFUSED: PowerBiResponse = { kind: "connection_failed" };

export function stubbed(variables: Record<string, string> = {}) {
  let now = 1_000_000;
  let answer: () => PowerBiResponse = () => NO_ROWS;
  const calls: number[] = [];
  const send = async () => {
    calls.push(now);
    return answer();
  };
  const client: PowerBiClient = { getReport: send, executeQuery: send, getRefreshHistory: send, checkReachable: send };
  const connector = createReportsConnector({ variables, client, clock: () => now });
  return {
    connector,
    calls: () => calls.length,
    /** Moves the clock the breaker and the request limit read; nothing waits. */
    advance: (milliseconds: number) => { now += milliseconds; },
    answers: (response: PowerBiResponse | (() => PowerBiResponse)) => { answer = typeof response === "function" ? response : () => response; },
    /** One read of a table as a user; the user is who the request limit counts. */
    read: (user = "user-a") => {
      const caller: ReportsUserCaller = { kind: "user", hubUserId: user, token: "test-only-token", requestId: `request-${calls.length}` };
      return connector.getViewerRows(caller, "Organisations");
    },
  };
}
