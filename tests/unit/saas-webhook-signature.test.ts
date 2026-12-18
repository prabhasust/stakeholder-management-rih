// F-041 T026: the signature and sending time of a delivery (FR-005, FR-006; data-model §5.1).
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { webhookWindowSeconds } from "../../services/bff/src/saas/settings";
import { checkSignature } from "../../services/bff/src/saas/webhook-signature";

const SECRET = "test-only-webhook-secret";
const BODY = Buffer.from('{"eventId":"SAAS-EVT-001"}');
const NOW = new Date("2026-12-08T10:00:00Z");
const nowSeconds = NOW.getTime() / 1000;

const header = (seconds: number, secret = SECRET, body = BODY): string =>
  `t=${seconds},v1=${createHmac("sha256", secret).update(`${seconds}.`).update(body).digest("hex")}`;
const check = (value: string | undefined, body = BODY, windowSeconds = 300) => checkSignature(value, body, SECRET, NOW, windowSeconds);

describe("the signature header", () => {
  it("accepts an HMAC-SHA256 over the sending time, a dot and the raw body", () => {
    expect(check(header(nowSeconds))).toBe("ok");
  });

  it("says when there is none", () => {
    expect(check(undefined)).toBe("signature_missing");
  });

  it.each(["", "v1=abc", `t=1,v1=${"A".repeat(64)}`, `t=x,v1=${"a".repeat(64)}`, `${header(nowSeconds)},v1=${"a".repeat(64)}`])(
    "refuses %j as malformed", (value) => {
      expect(check(value)).toBe("signature_malformed");
    },
  );

  it("refuses a changed body or another secret", () => {
    expect(check(header(nowSeconds), Buffer.from('{"eventId":"SAAS-EVT-002"}'))).toBe("signature_mismatch");
    expect(check(header(nowSeconds, "another-secret"))).toBe("signature_mismatch");
  });
});

describe("the sending time window", () => {
  it.each([-299, -300, 299, 300])("accepts a delivery %i seconds from the hub's clock", (offset) => {
    expect(check(header(nowSeconds + offset))).toBe("ok");
  });

  it.each([-301, 301])("refuses a delivery %i seconds from the hub's clock", (offset) => {
    expect(check(header(nowSeconds + offset))).toBe("sending_time_outside_window");
  });

  it("may be set narrower and never wider than 300 seconds", () => {
    expect(webhookWindowSeconds(undefined)).toBe(300);
    expect(webhookWindowSeconds(60)).toBe(60);
    for (const bad of [301, 0, -1, 1.5, Number.NaN]) expect(() => webhookWindowSeconds(bad), String(bad)).toThrow(/window/);
  });
});
