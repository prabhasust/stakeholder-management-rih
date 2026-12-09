// T010 (f) (F-028 US3; FR-015, NFR-SEC-L01; plan feedback 1 item 4; T-DECL-07): a decline must not look like an attack.
// Ten declined questions in ten minutes by one user, taken from the hub's own outbox and given to SYS-011's rules
// (F-008), raise no `repeated_denials` and no `ai_permission_test_failure` alert. The control: five `access.denied`
// events for the same user in the same window still raise `repeated_denials`, so the rule is not weakened.
// F-008's rules are not changed. Synthetic data only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildSecurityEvent } from "../../packages/security-domain/src/events/security-event";
import { MonitoringState } from "../../mocks/sys-011-security-monitoring/state";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { aiQueryEvents, askHub, profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { assistantSeedQuestions } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const USER = ASSISTANT_TEST_USERS.networkEngagerSensitive;

describe("T-DECL-07 declined questions raise no alert; the control case still does", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2_000) }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("ten declined questions by one user: no repeated_denials and no ai_permission_test_failure", async () => {
    const token = await system.tokenFor(USER);
    const declined = assistantSeedQuestions().filter((question) => question.questionKind === "off-topic" || question.questionKind === "opinion");
    expect(declined.length).toBeGreaterThanOrEqual(10);
    for (const question of declined.slice(0, 10)) {
      expect((await askHub(system, { token, body: { question: question.question } })).json().outcome).toBe("declined");
    }
    const events = (await aiQueryEvents(system)).filter((event) => event.user === USER && event.detail.startsWith("step=declined;"));
    expect(events).toHaveLength(10);

    const monitoring = new MonitoringState(1_000_000);
    monitoring.receive(events, undefined, new Date());
    const rules = monitoring.listAlerts().map((alert) => alert.rule);
    expect(rules).not.toContain("repeated_denials");
    expect(rules).not.toContain("ai_permission_test_failure");
  });

  it("control: five access.denied events for the same user in the same ten minutes still raise repeated_denials", () => {
    const start = Date.now();
    const denied = Array.from({ length: 5 }, (_, index) => buildSecurityEvent({
      time: new Date(start + index * 1000).toISOString(), source: "srih-hub", type: "access.denied", user: USER, scope: "network",
      sensitivity: "sensitive", record: { table: "interaction", id: `00000000-0000-4000-8000-00000000000${index}` }, result: "denied",
      detail: `step=record-door;door=records;requestId=00000000-0000-4000-8000-00000000010${index}`,
    }));
    const monitoring = new MonitoringState(1_000_000);
    monitoring.receive(denied, undefined, new Date());
    expect(monitoring.listAlerts().map((alert) => alert.rule)).toContain("repeated_denials");
  });
});
