// F-027 T005 (a), T-MODE-01, T-MODE-02, T-MODE-03: the settings of the reports connector, CON-10 (data-model §11;
// FR-034, FR-037, NFR-INT-05, SIM-CON-07). Simulated and sandbox differ by setting only; live is refused in every
// simulation environment; sandbox is refused, naming the condition, until each of its conditions is met.
import { describe, expect, it } from "vitest";
import { readReportsSettings, ReportsSettingsError } from "../../connectors/reports/settings";

const WORKSPACE_ID = "0e5a1000-0000-5000-8000-0000000f0271";
const REPORT_ID = "0e5a1000-0000-5000-8000-0000000f0272";
const DATASET_ID = "0e5a1000-0000-5000-8000-0000000f0273";

/** Everything sandbox needs, so a test can take one variable away and see what the refusal names. */
const COMPLETE_SANDBOX = {
  CON10_MODE: "sandbox",
  CON10_SANDBOX_URL: "https://reports-sandbox.example.test",
  CON10_WORKSPACE_ID: WORKSPACE_ID,
  CON10_REPORT_ID: REPORT_ID,
  CON10_DATASET_ID: DATASET_ID,
  CON10_PROCESSING_LOCATION: "Australia",
  CON10_PERMISSION_APPROVED: "true",
  CON10_REQUEST_LIMIT: "10",
} as const;

describe("T-MODE-01 simulated and sandbox differ by setting only", () => {
  it("fr_034 simulated uses CON10_SIMULATED_URL, and the loopback mock address when it is not set", () => {
    expect(readReportsSettings({}).baseUrl).toBe("https://127.0.0.1:3449");
    expect(readReportsSettings({ CON10_SIMULATED_URL: "https://127.0.0.1:3999" })).toMatchObject({ mode: "simulated", baseUrl: "https://127.0.0.1:3999" });
  });

  it("fr_034 sandbox uses CON10_SANDBOX_URL when all its conditions are met, with no other change", () => {
    expect(readReportsSettings(COMPLETE_SANDBOX)).toMatchObject({ mode: "sandbox", baseUrl: "https://reports-sandbox.example.test", processingLocation: "Australia" });
  });

  it("fr_034 simulated hands the data-class filter Australia: the mock is on loopback on this machine", () => {
    expect(readReportsSettings({}).processingLocation).toBe("Australia");
  });

  it("fr_034 the defaults are the limits of data-model §11 and DEC-F027-06", () => {
    expect(readReportsSettings({})).toMatchObject({
      attemptTimeoutMilliseconds: 4000, viewBudgetMilliseconds: 9000, retryLimit: 1, backOffMilliseconds: 250,
      breakerFailureThreshold: 5, breakerOpenMilliseconds: 30_000, maxRows: 100_000, maxReplyBytes: 50_000_000,
      requestLimit: { requests: 1000, unit: "second" }, approvedDataClasses: ["general", "sensitive"], minTlsVersion: "TLSv1.2",
    });
  });
});

describe("T-MODE-02 live is refused in every simulation environment", () => {
  it("fr_034 CON10_MODE=live is refused at construction with a plain reason", () => {
    expect(() => readReportsSettings({ CON10_MODE: "live" })).toThrow(ReportsSettingsError);
    expect(() => readReportsSettings({ CON10_MODE: "live" })).toThrow(/CON10_MODE=live is refused/);
  });

  it("fr_034 a mode it does not know is refused", () => {
    expect(() => readReportsSettings({ CON10_MODE: "production" })).toThrow(/CON10_MODE/);
  });

  it("fr_034 live is refused even when every sandbox condition is met", () => {
    expect(() => readReportsSettings({ ...COMPLETE_SANDBOX, CON10_MODE: "live" })).toThrow(/live/);
  });
});

describe("T-MODE-03 sandbox is refused while any one condition is unmet, and values outside their range are refused", () => {
  it.each([
    ["CON10_PROCESSING_LOCATION", undefined],
    ["CON10_PROCESSING_LOCATION", "UnitedStates"],
    ["CON10_PERMISSION_APPROVED", undefined],
    ["CON10_PERMISSION_APPROVED", "false"],
    ["CON10_REQUEST_LIMIT", undefined],
  ])("fr_037 sandbox with %s = %s alone is refused, and the reason names the variable", (variable, value) => {
    const variables: Record<string, string | undefined> = { ...COMPLETE_SANDBOX, [variable]: value };
    expect(() => readReportsSettings(variables)).toThrow(ReportsSettingsError);
    expect(() => readReportsSettings(variables)).toThrow(new RegExp(variable));
  });

  it("fr_037 sandbox with every unmet condition at once names each of them", () => {
    const message = (() => {
      try {
        readReportsSettings({ ...COMPLETE_SANDBOX, CON10_PROCESSING_LOCATION: undefined, CON10_PERMISSION_APPROVED: undefined, CON10_REQUEST_LIMIT: undefined });
        return "";
      } catch (error) {
        return (error as Error).message;
      }
    })();
    for (const variable of ["CON10_PROCESSING_LOCATION", "CON10_PERMISSION_APPROVED", "CON10_REQUEST_LIMIT"]) expect(message).toContain(variable);
  });

  it("fr_034 sandbox is refused when the mock's run credential is set: it belongs to the mock only", () => {
    expect(() => readReportsSettings({ ...COMPLETE_SANDBOX, CON10_MOCK_RUN_CREDENTIAL: "MOCK-TOKEN-run" })).toThrow(/CON10_MOCK_RUN_CREDENTIAL/);
  });

  it("fr_034 simulated keeps the run credential, which the mock needs", () => {
    expect(readReportsSettings({ CON10_MOCK_RUN_CREDENTIAL: "MOCK-TOKEN-run" }).mockRunCredential).toBe("MOCK-TOKEN-run");
  });

  it.each(["999", "4001", "0", "-5", "ten", "2000.5"])("nfr_int_05 CON10_ATTEMPT_TIMEOUT_MS %s is refused (1,000 to 4,000)", (value) => {
    expect(() => readReportsSettings({ CON10_ATTEMPT_TIMEOUT_MS: value })).toThrow(/CON10_ATTEMPT_TIMEOUT_MS/);
  });

  it.each(["1000", "2500", "4000"])("nfr_int_05 CON10_ATTEMPT_TIMEOUT_MS %s is accepted", (value) => {
    expect(readReportsSettings({ CON10_ATTEMPT_TIMEOUT_MS: value }).attemptTimeoutMilliseconds).toBe(Number(value));
  });

  it.each(["0", "100001", "-1", "many"])("nfr_int_05 CON10_MAX_ROWS %s is refused (1 to 100,000)", (value) => {
    expect(() => readReportsSettings({ CON10_MAX_ROWS: value })).toThrow(/CON10_MAX_ROWS/);
  });

  it.each(["0", "50000001", "-1", "big"])("nfr_int_05 CON10_MAX_REPLY_BYTES %s is refused (1 to 50,000,000)", (value) => {
    expect(() => readReportsSettings({ CON10_MAX_REPLY_BYTES: value })).toThrow(/CON10_MAX_REPLY_BYTES/);
  });

  it("nfr_int_05 the largest values are accepted", () => {
    expect(readReportsSettings({ CON10_MAX_ROWS: "100000", CON10_MAX_REPLY_BYTES: "50000000" })).toMatchObject({ maxRows: 100_000, maxReplyBytes: 50_000_000 });
  });

  it("nfr_int_05 an http:// simulated address is refused", () => {
    expect(() => readReportsSettings({ CON10_SIMULATED_URL: "http://127.0.0.1:3449" })).toThrow(/https/);
  });

  it("nfr_int_05 an http:// sandbox address is refused", () => {
    expect(() => readReportsSettings({ ...COMPLETE_SANDBOX, CON10_SANDBOX_URL: "http://reports-sandbox.example.test" })).toThrow(/https/);
  });
});
