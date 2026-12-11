// F-033 T062 (FR-017, FR-035, FR-041): the notes gateway calls the connector as the signed-in user with that user's own
// token; a user the simulated run does not know gets an empty token and the connector refuses `unauthorised`; there is
// no service-identity path.
import { describe, expect, it, vi } from "vitest";
import { createNotesGateway } from "../../services/bff/src/onenote/notes-gateway";
import type { NotesPort } from "../../connectors/onenote-notes/port";

function fakeConnector() {
  const ok = async () => ({ status: "success" }) as never;
  const calls = { listOwnNotebooks: vi.fn(ok), listSections: vi.fn(ok), listPages: vi.fn(ok), readPage: vi.fn(ok) };
  return { connector: calls as unknown as NotesPort, calls };
}

describe("fr_035 notes gateway", () => {
  it("passes the user's own token, identity and request id to every read", async () => {
    const { connector, calls } = fakeConnector();
    const notes = createNotesGateway(connector).forUser({ reference: "u-1", token: "test-only-tok-1" }, "req-1");
    const context = { identity: { kind: "signed-in", reference: "u-1" }, userToken: "test-only-tok-1", requestContext: { requestIdentifier: "req-1" } };
    await notes.listOwnNotebooks();
    await notes.listSections("NB-1");
    await notes.listPages("SEC-1", "100");
    await notes.readPage("PG-1");
    expect(calls.listOwnNotebooks).toHaveBeenCalledWith(context);
    expect(calls.listSections).toHaveBeenCalledWith(context, "NB-1");
    expect(calls.listPages).toHaveBeenCalledWith(context, "SEC-1", "100");
    expect(calls.readPage).toHaveBeenCalledWith(context, "PG-1");
  });

  it("in simulated mode maps the user to their run token, and an unknown user gets an empty token (fail closed)", async () => {
    const { connector, calls } = fakeConnector();
    const gateway = createNotesGateway(connector, ({ oid }) => (oid === "u-1" ? "test-only-run-tok" : undefined));
    await gateway.forUser({ reference: "u-1", token: "test-only-ignored" }, "r").listOwnNotebooks();
    await gateway.forUser({ reference: "u-2", token: "test-only-other" }, "r").listOwnNotebooks();
    expect((calls.listOwnNotebooks.mock.calls[0] as unknown[])[0]).toMatchObject({ userToken: "test-only-run-tok" });
    expect((calls.listOwnNotebooks.mock.calls[1] as unknown[])[0]).toMatchObject({ userToken: "" });
  });
});
