// Health routes (BE-15). Neither needs a token and neither returns data. Readiness says which dependency is not ready, without detail.
import type { ServerResponse } from "node:http";
import type { TokenVerifier } from "../auth/token-verifier";

function send(response: ServerResponse, status: number, body: object): void {
  response.statusCode = status;
  response.setHeader("content-type", "application/json");
  response.setHeader("cache-control", "no-store");
  response.end(JSON.stringify(body));
}

export function sendLiveness(response: ServerResponse): void {
  send(response, 200, { status: "ok" });
}

/** Ready only when the profile is valid (it was checked at start-up) and the issuer's keys are held or can be read now. */
export async function sendReadiness(response: ServerResponse, verifier: TokenVerifier): Promise<void> {
  const keysReady = await verifier.isReady();
  send(response, keysReady ? 200 : 503, {
    status: keysReady ? "ok" : "not_ready",
    dependencies: [
      { name: "environment_profile", status: "ok" },
      { name: "issuer_keys", status: keysReady ? "ok" : "not_ready" },
    ],
  });
}
