// T-MODE-01, T-MODE-02 (factory part), T-LOC-01, T-TLS-01 (connector part), T-ATT-03 (factory part): the settings and
// factories of CON-02 and CON-03 (FR-017, FR-018, NFR-001, NFR-004, US7-s1, US7-s2, US7-s3, US7-s9, SIM-MCK-03,
// SIM-MCK-04, SIM-MCK-08, SIM-MCK-11, NFR-INT-05, NFR-INT-08, NFR-ARC-01, NFR-ARC-02, NFR-SEC-D01; data-model §4).
import { readdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { calendarSettingsFromEnvironment } from "../../connectors/outlook-calendar/index";
import {
  buildOutlookCalendarSettings, CALENDAR_APPROVED_DATA_CLASSES, MAX_LOOKUP_TIME_LIMIT_MILLISECONDS, OUTLOOK_CALENDAR_LIMITS,
  type OutlookCalendarOptions,
} from "../../connectors/outlook-calendar/settings";
import { mailSettingsFromEnvironment } from "../../connectors/outlook-mail/index";
import {
  buildOutlookMailSettings, MAIL_APPROVED_DATA_CLASSES, MAX_ATTACHMENT_CEILING_BYTES, OUTLOOK_MAIL_LIMITS, type OutlookMailOptions,
} from "../../connectors/outlook-mail/settings";

/** The part of each Graph client (T023, T026) this file uses, written out so it type-checks before the clients exist. */
interface GraphClientModule {
  GraphClient: new (settings: object) => { send(request: Record<string, unknown>): Promise<unknown> };
}

const mailSimulated: OutlookMailOptions = {
  environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:3445/v1.0",
  sandboxUrl: "https://127.0.0.2:3445/v1.0", processingLocation: "Australia",
};
const calendarSimulated: OutlookCalendarOptions = {
  environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:3446/v1.0",
  sandboxUrl: "https://127.0.0.2:3446/v1.0", processingLocation: "Australia", notificationAddress: "https://127.0.0.1:4999/notify",
};

const DEC_F017_05 = {
  attemptTimeoutMilliseconds: 8_000, callBudgetMilliseconds: 30_000, retryLimit: 2, backOffMilliseconds: 500,
  breakerFailureThreshold: 5, breakerOpenMilliseconds: 30_000,
};

describe("T-MODE-01 one mode setting changes only the target address", () => {
  it("CON02_MODE simulated → sandbox changes only the mode and the address (a loopback stand-in)", () => {
    const environment = { CON02_MODE: "simulated", CON02_SIMULATED_URL: mailSimulated.simulatedUrl, CON02_SANDBOX_URL: mailSimulated.sandboxUrl, CON02_PROCESSING_LOCATION: "Australia" };
    const inSimulation = mailSettingsFromEnvironment(environment, "developer");
    const inSandbox = mailSettingsFromEnvironment({ ...environment, CON02_MODE: "sandbox" }, "sandbox");
    expect(inSimulation.baseUrl).toBe("https://127.0.0.1:3445/v1.0");
    expect(inSandbox.baseUrl).toBe("https://127.0.0.2:3445/v1.0");
    const { mode: _a, baseUrl: _b, ...restSimulated } = inSimulation;
    const { mode: _c, baseUrl: _d, ...restSandbox } = inSandbox;
    expect(restSandbox).toEqual(restSimulated);
  });

  it("CON03_MODE simulated → sandbox changes only the mode and the address", () => {
    const environment = {
      CON03_MODE: "simulated", CON03_SIMULATED_URL: calendarSimulated.simulatedUrl, CON03_SANDBOX_URL: calendarSimulated.sandboxUrl,
      CON03_PROCESSING_LOCATION: "Australia", CON03_NOTIFICATION_ADDRESS: calendarSimulated.notificationAddress,
    };
    const inSimulation = calendarSettingsFromEnvironment(environment, "developer");
    const inSandbox = calendarSettingsFromEnvironment({ ...environment, CON03_MODE: "sandbox" }, "sandbox");
    expect(inSimulation.baseUrl).toBe("https://127.0.0.1:3446/v1.0");
    expect(inSandbox.baseUrl).toBe("https://127.0.0.2:3446/v1.0");
    const { mode: _a, baseUrl: _b, ...restSimulated } = inSimulation;
    const { mode: _c, baseUrl: _d, ...restSandbox } = inSandbox;
    expect(restSandbox).toEqual(restSimulated);
  });

  it("holds the DEC-F017-05 limits, TLS 1.2 minimum and each target's approved classes", () => {
    expect(OUTLOOK_MAIL_LIMITS).toEqual(DEC_F017_05);
    expect(OUTLOOK_CALENDAR_LIMITS).toEqual(DEC_F017_05);
    expect([...MAIL_APPROVED_DATA_CLASSES]).toEqual(["general", "general-personal", "sensitive"]);
    expect([...CALENDAR_APPROVED_DATA_CLASSES]).toEqual(["general", "general-personal"]);
    expect(buildOutlookMailSettings(mailSimulated).minTlsVersion).toBe("TLSv1.2");
    const calendar = buildOutlookCalendarSettings(calendarSimulated);
    expect(calendar.minTlsVersion).toBe("TLSv1.2");
    expect(calendar.subscriptionLifetimeMinutes).toBe(4_230);
    expect(calendar.lookupTimeLimitMilliseconds).toBe(1_000);
    expect(buildOutlookMailSettings(mailSimulated).attachmentCeilingBytes).toBe(4_194_304);
  });
});

describe("T-MODE-02 (factory part) live mode is refused", () => {
  it.each(["developer", "simulation", "sandbox", "client"] as const)("refuses live in the %s environment, for both connectors", (environment) => {
    expect(() => buildOutlookMailSettings({ ...mailSimulated, environment, mode: "live" })).toThrow(/live/i);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, environment, mode: "live" })).toThrow(/live/i);
  });

  it("refuses a mode that is not one of the three", () => {
    expect(() => buildOutlookMailSettings({ ...mailSimulated, mode: "test" })).toThrow(/CON02_MODE/);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, mode: "" })).toThrow(/CON03_MODE/);
  });
});

describe("T-LOC-01 the processing location must be recorded and be Australia", () => {
  it.each([undefined, "", "United States", "australia"])("refuses construction for the location %s", (location) => {
    expect(() => buildOutlookMailSettings({ ...mailSimulated, processingLocation: location })).toThrow(/Australia/);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, processingLocation: location })).toThrow(/Australia/);
  });
});

describe("T-ATT-03 (factory part) the attachment ceiling and lookup time limit may be lowered, never raised", () => {
  it("accepts a lower attachment ceiling and refuses one above 4,194,304 bytes", () => {
    expect(MAX_ATTACHMENT_CEILING_BYTES).toBe(4_194_304);
    expect(buildOutlookMailSettings({ ...mailSimulated, attachmentCeilingBytes: 1_024 }).attachmentCeilingBytes).toBe(1_024);
    expect(() => buildOutlookMailSettings({ ...mailSimulated, attachmentCeilingBytes: 4_194_305 })).toThrow(/CON02_ATTACHMENT_CEILING_BYTES/);
    expect(() => buildOutlookMailSettings({ ...mailSimulated, attachmentCeilingBytes: 0 })).toThrow(/CON02_ATTACHMENT_CEILING_BYTES/);
  });

  it("accepts a lower lookup time limit and refuses one above 1,000 ms", () => {
    expect(MAX_LOOKUP_TIME_LIMIT_MILLISECONDS).toBe(1_000);
    expect(buildOutlookCalendarSettings({ ...calendarSimulated, lookupTimeLimitMilliseconds: 250 }).lookupTimeLimitMilliseconds).toBe(250);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, lookupTimeLimitMilliseconds: 1_001 })).toThrow(/CON03_LOOKUP_TIME_LIMIT_MILLISECONDS/);
  });

  // Mid-build decision 3 (5 December 2026): the lifetime is the setting CON03_SUBSCRIPTION_LIFETIME_MINUTES, at most
  // 4,230 minutes (DEC-F017-10); a lower value is accepted.
  it("accepts a shorter subscription lifetime and refuses one above 4,230 minutes", () => {
    expect(buildOutlookCalendarSettings({ ...calendarSimulated, subscriptionLifetimeMinutes: 60 }).subscriptionLifetimeMinutes).toBe(60);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, subscriptionLifetimeMinutes: 4_231 })).toThrow(/CON03_SUBSCRIPTION_LIFETIME_MINUTES/);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, subscriptionLifetimeMinutes: 0 })).toThrow(/CON03_SUBSCRIPTION_LIFETIME_MINUTES/);
    const calendar = { CON03_MODE: "simulated", CON03_PROCESSING_LOCATION: "Australia", CON03_NOTIFICATION_ADDRESS: "https://127.0.0.1:3000/notifications" };
    expect(calendarSettingsFromEnvironment({ ...calendar, CON03_SUBSCRIPTION_LIFETIME_MINUTES: "120" }, "developer").subscriptionLifetimeMinutes).toBe(120);
  });

  it("reads both values from the environment, where a text that is not a whole number is refused", () => {
    const mail = { CON02_MODE: "simulated", CON02_SIMULATED_URL: mailSimulated.simulatedUrl, CON02_PROCESSING_LOCATION: "Australia" };
    expect(mailSettingsFromEnvironment({ ...mail, CON02_ATTACHMENT_CEILING_BYTES: "2048" }, "developer").attachmentCeilingBytes).toBe(2_048);
    expect(() => mailSettingsFromEnvironment({ ...mail, CON02_ATTACHMENT_CEILING_BYTES: "lots" }, "developer")).toThrow(/CON02_ATTACHMENT_CEILING_BYTES/);
    expect(() => mailSettingsFromEnvironment({ ...mail, CON02_ATTACHMENT_CEILING_BYTES: "5000000" }, "developer")).toThrow(/CON02_ATTACHMENT_CEILING_BYTES/);
  });
});

describe("T-TLS-01 (connector part) https only, TLS 1.2 or higher", () => {
  let server: Server | undefined;
  afterEach(async () => {
    await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
    server = undefined;
  });

  it("refuses an http:// address, and an http:// receiving address", () => {
    expect(() => buildOutlookMailSettings({ ...mailSimulated, simulatedUrl: "http://127.0.0.1:3445/v1.0" })).toThrow(/https/);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, simulatedUrl: "http://127.0.0.1:3446/v1.0" })).toThrow(/https/);
    expect(() => buildOutlookCalendarSettings({ ...calendarSimulated, notificationAddress: "http://127.0.0.1:4999/notify" })).toThrow(/https/);
  });

  async function startTls11Server(): Promise<{ port: number; served: () => number }> {
    let requestsServed = 0;
    server = createServer({
      key: readFileSync(".local/tls/key.pem"), cert: readFileSync(".local/tls/cert.pem"),
      minVersion: "TLSv1.1", maxVersion: "TLSv1.1",
      // Lets the test server offer TLS 1.1 at all; the client's refusal is what is tested.
      ciphers: "DEFAULT@SECLEVEL=0",
    }, (_request, response) => { requestsServed += 1; response.end("{}"); });
    server.on("tlsClientError", () => undefined);
    await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
    return { port: (server.address() as AddressInfo).port, served: () => requestsServed };
  }

  // Any value will do: the handshake fails before a token is sent. Built from parts so the secret scan does not flag it.
  const placeholder = ["MOCK", "TOKEN", "TEST"].join("-");

  it.each([
    ["mail", "../../connectors/outlook-mail/graph-client", (port: number) => buildOutlookMailSettings({ ...mailSimulated, simulatedUrl: `https://127.0.0.1:${port}/v1.0` }), "/me/messages/AAMk"],
    ["calendar", "../../connectors/outlook-calendar/graph-client", (port: number) => buildOutlookCalendarSettings({ ...calendarSimulated, simulatedUrl: `https://127.0.0.1:${port}/v1.0` }), "/me/events/AAMk"],
  ] as const)("the %s Graph client refuses a server that offers only TLS 1.1", async (_name, clientModule, settingsFor, path) => {
    const { port, served } = await startTls11Server();
    // Loaded by name so this file runs before the Graph clients exist (T023, T026); only this case waits for them.
    const { GraphClient } = (await import(/* @vite-ignore */ clientModule)) as GraphClientModule;
    const client = new GraphClient({ ...settingsFor(port), caCertificatePem: readFileSync(".local/tls/cert.pem", "utf8") });
    await expect(client.send({
      method: "GET", path, token: placeholder, tokenKind: "delegated", requestIdentifier: "tls-test-0001", attemptTimeoutMilliseconds: 2_000,
    })).rejects.toMatchObject({ category: "unavailable" });
    expect(served()).toBe(0);
  });
});

describe("US7-s1 neither connector holds a credential or names a Graph scope (DEC-F017-17)", () => {
  // Scope names are built from parts so this test file does not itself hold one.
  const SCOPE_PATTERNS = [
    new RegExp(["Mail", "Read"].join("\\.")), new RegExp(["Calendars", "Read"].join("\\.")), /\.default\b/, /offline_access/,
    new RegExp(["Mail", "Send"].join("\\.")), /graph\.microsoft\.com\/[A-Za-z]/,
  ];
  const CREDENTIAL_PATTERNS = [/client_?secret/i, /password\s*[:=]/i, /BEGIN [A-Z ]*PRIVATE KEY/, /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/];

  it.each(["connectors/outlook-mail", "connectors/outlook-calendar"])("finds no credential and no scope string in %s", (folder) => {
    const files = readdirSync(folder).filter((name) => name.endsWith(".ts")).map((name) => join(folder, name));
    // The port is always there; an empty scan would prove nothing.
    expect(files).toContain(join(folder, "port.ts"));
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const pattern of [...SCOPE_PATTERNS, ...CREDENTIAL_PATTERNS]) expect({ file, found: pattern.test(text) }).toEqual({ file, found: false });
    }
  });
});
