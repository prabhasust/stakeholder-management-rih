// F-017 T022 (T-OPS-01 contract part; FR-002, Story 1 scenario 3): the mail contract and port offer one read of one
// message and its attachments, and nothing else: no list, search, send, change or delete, and no `/users/` path.
import { describe, expect, it } from "vitest";
import { createOutlookMailConnector } from "../../connectors/outlook-mail";
import { MAIL_PORT_CAPABILITIES } from "../../connectors/outlook-mail/port";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";

const contract = loadOpenApiContract("specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml");
const METHODS = ["get", "put", "post", "patch", "delete", "head", "options", "trace"];

describe("T-OPS-01 (contract part) read only, own mailbox only", () => {
  it("has only /me/messages paths, and GET as the only method", () => {
    expect(contract.paths.length).toBeGreaterThan(0);
    for (const path of contract.paths) {
      expect(path.startsWith("/me/messages/"), path).toBe(true);
      const methods = Object.keys(contract.document.paths[path] as object).filter((key) => METHODS.includes(key));
      expect(methods, path).toEqual(["get"]);
    }
  });

  it("gives the connector exactly the port's four operations", () => {
    const connector = createOutlookMailConnector({ environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:3445/v1.0", processingLocation: "Australia" });
    expect(connector.capabilities()).toEqual([...MAIL_PORT_CAPABILITIES]);
    const operations = Object.getOwnPropertyNames(Object.getPrototypeOf(connector)).filter((name) => name !== "constructor" && typeof (connector as unknown as Record<string, unknown>)[name] === "function");
    const publicOperations = operations.filter((name) => (MAIL_PORT_CAPABILITIES as readonly string[]).includes(name) || !name.startsWith("private"));
    for (const name of publicOperations.filter((name) => /^(send|list|search|delete|move|forward|reply|update|create)/i.test(name))) {
      throw new Error(`The mail connector offers ${name}`);
    }
  });
});
