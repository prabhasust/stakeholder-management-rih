// F-033 T039 (FR-035, FR-038): the workbooks gateway calls the connector as the signed-in user with that user's own
// token; a user the simulated run does not know gets an empty token and the connector refuses `unauthorised`.
import { describe, expect, it, vi } from "vitest";
import { createWorkbooksGateway } from "../../services/bff/src/exports/workbooks-gateway";
import type { WorkbooksPort } from "../../connectors/excel-workbooks/port";

const columns = [{ header: "Name", dataClass: "general" }] as never;
function fakeConnector() {
  const readTable = vi.fn(async () => ({ status: "success" }) as never);
  return { connector: { readTable } as unknown as WorkbooksPort, readTable };
}

describe("fr_035 workbooks gateway", () => {
  it("passes the user's own token, identity and request id to the connector", async () => {
    const { connector, readTable } = fakeConnector();
    await createWorkbooksGateway(connector).forUser({ reference: "u-1", token: "test-only-tok-1" }, "req-1").readTable("a/b.xlsx", "T", columns);
    expect(readTable).toHaveBeenCalledWith(
      { identity: { kind: "signed-in", reference: "u-1" }, userToken: "test-only-tok-1", requestContext: { requestIdentifier: "req-1" } },
      "a/b.xlsx", "T", columns,
    );
  });

  it("in simulated mode maps the user to their run token, and an unknown user gets an empty token", async () => {
    const { connector, readTable } = fakeConnector();
    const gateway = createWorkbooksGateway(connector, ({ oid }) => (oid === "u-1" ? "test-only-run-tok" : undefined));
    await gateway.forUser({ reference: "u-1", token: "test-only-ignored" }, "r").readTable("a.xlsx", "T", columns);
    await gateway.forUser({ reference: "u-2", token: "test-only-other" }, "r").readTable("a.xlsx", "T", columns);
    expect((readTable.mock.calls[0] as unknown[])[0]).toMatchObject({ userToken: "test-only-run-tok" });
    expect((readTable.mock.calls[1] as unknown[])[0]).toMatchObject({ userToken: "" });
  });
});
