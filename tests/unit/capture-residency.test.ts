// F-018 T077 (TS-44; NFR-002): every component capture uses records its processing location as Australia. Capture adds
// no hosting of its own: its five tables are in the record store, and it reaches mail, calendar, documents and labels
// through the connectors the start builds.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createOutlookCalendarConnector } from "../../connectors/outlook-calendar";
import { createOutlookMailConnector } from "../../connectors/outlook-mail";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";

/** Where the local start builds the mail, documents, labels and calendar connectors capture calls. */
const START_FILE = "scripts/simulated-access-services.ts";

const ELSEWHERE = { environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:1", processingLocation: "Singapore" } as const;

describe("TS-44 where capture's components process data", () => {
  it("nfr_002 each of the connectors the start builds is recorded in Australia: capture's four, and F-033's workbooks and notes", () => {
    const recorded = [...readFileSync(START_FILE, "utf8").matchAll(/processingLocation: "([^"]*)"/g)].map((found) => found[1]);

    expect(recorded).toEqual(Array(6).fill("Australia"));
  });

  it("nfr_002 the record store that holds capture's tables is recorded in Australia", () => {
    expect(DEFAULT_CONNECTOR_SETTINGS.processingLocation).toBe("Australia");
  });

  it("nfr_002 the mail and calendar connectors are not built for any other place", () => {
    expect(() => createOutlookMailConnector(ELSEWHERE)).toThrow(/Australia/);
    expect(() => createOutlookCalendarConnector({ ...ELSEWHERE, notificationAddress: "https://127.0.0.1/none" })).toThrow(/Australia/);
  });
});
