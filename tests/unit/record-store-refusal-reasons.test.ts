// The error mapping of CR-F022-03 (T008; FR-016, FR-025, FR-026; data-model.md section 6): a 409 whose message is
// "SRIH:<rule>:<reason>" is a business refusal. The connector reports it as category `refused` with the reason, never
// retries it, and a 400 or 403 still reads the third part as a column. Rule ids are RS-38 to RS-44 (T003 renumbering).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { makeFailure } from "../../connectors/record-store/failure";
import { interpretVendorReply, type VendorReply } from "../../connectors/record-store/vendor-errors";
import { isEligibleRetryCategory, retryConnectorCall } from "../../connectors/shared/retry";

const OVERLAY_PATH = "specs/022-issues-positions-and-message/contracts/record-store-f022.openapi.yaml";
const overlay = parse(readFileSync(OVERLAY_PATH, "utf8")) as {
  "x-srih-refusal-reasons": string[];
  components: { schemas: { RefusedError: { properties: { error: { properties: { message: { pattern: string } } } } } } };
};
const REASONS = overlay["x-srih-refusal-reasons"];
const MESSAGE_PATTERN = new RegExp(overlay.components.schemas.RefusedError.properties.error.properties.message.pattern);

const reply = (status: number, message: string): VendorReply => ({ status, headers: {}, body: { error: { code: "0x80040265", message } } });

describe("T-CON-06 the 15 refusal reasons", () => {
  it("fr_016 the overlay lists exactly the 15 reasons of data-model section 6", () => {
    expect(REASONS).toHaveLength(15);
    expect(new Set(REASONS).size).toBe(15);
  });

  it.each(REASONS)("fr_025 a 409 SRIH:RS-40:%s is a refused failure carrying its reason", (reason) => {
    const message = `SRIH:RS-40:${reason}`;
    expect(message).toMatch(MESSAGE_PATTERN);
    expect(interpretVendorReply(reply(409, message))).toEqual({ category: "refused", ruleId: "RS-40", reason });
  });

  it("fr_025 a 409 with no reason, or a reason the overlay does not list, stays a conflict", () => {
    expect(interpretVendorReply(reply(409, "Concurrent update"))).toEqual({ category: "conflict" });
    expect(interpretVendorReply(reply(409, "SRIH:RS-40:made_up_reason"))).toEqual({ category: "conflict" });
  });
});

describe("T-CON-06 other statuses are read as before", () => {
  it("fr_025 a 400 and a 403 still read the third part as a column, and carry no reason", () => {
    const column = (name: string) => `field:${name}`;
    expect(interpretVendorReply(reply(400, "SRIH:RS-39:srih_status"), column)).toEqual({ category: "bad_data", ruleId: "RS-39", fieldName: "field:srih_status" });
    expect(interpretVendorReply(reply(403, "SRIH:RS-40:not_allowed"), column)).toEqual({ category: "not_allowed", ruleId: "RS-40", fieldName: "field:not_allowed" });
  });
});

describe("T-CON-06 the failure and the retry step", () => {
  it("fr_026 ConnectorFailure.reason is set only with the category refused", () => {
    expect(makeFailure("refused", { ruleId: "RS-40", reason: "own_draft" })).toEqual({ category: "refused", retryable: false, ruleId: "RS-40", reason: "own_draft" });
    expect(makeFailure("conflict", { reason: "own_draft" }).reason).toBeUndefined();
  });

  it("fr_026 a refused action is never sent twice: one store call, then the failure comes out unchanged", async () => {
    let storeCalls = 0;
    const failure = makeFailure("refused", { ruleId: "RS-40", reason: "approver_is_self" });
    const sendOnce = () => { storeCalls += 1; return Promise.reject(failure); };
    await expect(retryConnectorCall(sendOnce, { retryLimit: 3, backOffMilliseconds: 1, timeoutMilliseconds: 1000, isEligible: isEligibleRetryCategory }))
      .rejects.toMatchObject({ category: "refused", reason: "approver_is_self", retryable: false });
    expect(storeCalls).toBe(1);
  });
});
