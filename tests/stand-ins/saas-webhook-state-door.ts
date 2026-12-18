// Test-only route `GET /api/test/saas/webhook-state` (F-041 data-model §7.2): how many deliveries the hub has kept and
// how many outcomes it has recorded, so the ring-fence probe can see that an unsigned delivery changed nothing. NOT a
// product door: it is mounted only by tests through the backend's `testRoutes`, which the backend refuses unless the
// mode is simulated and SRIH_TEST_HARNESS=1 (LS-08). The backend's token checks run before it.
import type { TestRoutes } from "../../services/bff/src/server";

export const WEBHOOK_STATE_PATH = "/api/test/saas/webhook-state";

export function createWebhookStateDoor(counts: () => Promise<{ accepted: number; outcomes: number }>): TestRoutes {
  return async (request, response, call) => {
    if (request.method !== "GET" || call.url.pathname !== WEBHOOK_STATE_PATH) return false;
    response.statusCode = 200;
    response.setHeader("content-type", "application/json");
    response.setHeader("cache-control", "no-store");
    response.end(JSON.stringify(await counts()));
    return true;
  };
}
