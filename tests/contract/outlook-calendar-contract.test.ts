// F-017 T025 (T-OPS-02 contract part; FR-006, Story 2): the calendar contract and port read events and look after
// subscriptions, and nothing else: no event is created, changed, accepted, declined or deleted, and no `/users/` path.
import { describe, expect, it } from "vitest";
import { createOutlookCalendarConnector } from "../../connectors/outlook-calendar";
import { CALENDAR_PORT_CAPABILITIES } from "../../connectors/outlook-calendar/port";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";

const contract = loadOpenApiContract("specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml");
const METHODS = ["get", "put", "post", "patch", "delete", "head", "options", "trace"];
const methodsOf = (path: string) => Object.keys(contract.document.paths[path] as object).filter((key) => METHODS.includes(key));

describe("T-OPS-02 (contract part) no event write, own calendar only", () => {
  it("reads events with GET only, and writes nothing but the caller's own subscriptions", () => {
    expect(contract.paths.length).toBeGreaterThan(0);
    for (const path of contract.paths) {
      expect(path.includes("/users/"), path).toBe(false);
      if (path.startsWith("/me/")) expect(methodsOf(path), path).toEqual(["get"]);
      else expect(path.startsWith("/subscriptions"), path).toBe(true);
    }
  });

  it("gives the connector exactly the port's operations, with no event write among them", () => {
    const connector = createOutlookCalendarConnector({
      environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:3446/v1.0", processingLocation: "Australia",
      notificationAddress: "https://127.0.0.1:9/outlook/notifications",
    });
    expect(connector.capabilities()).toEqual([...CALENDAR_PORT_CAPABILITIES]);
    const operations = Object.getOwnPropertyNames(Object.getPrototypeOf(connector)).filter((name) => name !== "constructor");
    expect(operations.filter((name) => /^(create|update|accept|decline|delete|send|move|cancel|forward)/i.test(name))).toEqual([]);
  });
});
