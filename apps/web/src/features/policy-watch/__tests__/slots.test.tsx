// @vitest-environment jsdom
// F-045 T066 (FR-009, US2-5): the Policy watch feature registers its linked-items section for the issue page (`srih_issue`) and the person
// page (`person`). The section asks for issues or people by the kind of page it is drawn on, and goes away when the registration is removed.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { recordPageSlotsOf } from "../../../shared/records/record-page-slots";
import { registerPolicyWatchSlots } from "../policy-watch-registrations";
import { PolicyWatchSignInContext } from "../policy-watch-session-provider";

afterEach(cleanup);

const answer = (body: unknown) => vi.fn(async (_address: string) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } }));
const signIn = (fetchImpl: typeof fetch) => ({ getToken: async () => "token", fetchImpl });

async function drawn(table: string, fetchImpl: typeof fetch) {
  const section = recordPageSlotsOf(table).summarySections;
  expect(section, `a section is registered for ${table}`).toBeDefined();
  render(<PolicyWatchSignInContext.Provider value={signIn(fetchImpl)}>{section!({ id: "record-1" })}</PolicyWatchSignInContext.Provider>);
  return screen.findByTestId("linked-watch-items");
}

describe("T066 slots for linked policy items", () => {
  it("US2-5 the issue page section asks for the items linked to that issue", async () => {
    const remove = registerPolicyWatchSlots();
    const fetchImpl = answer({ items: [], moreNotShown: false });
    await drawn("srih_issue", fetchImpl as unknown as typeof fetch);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe("/api/v1/policy-watch/linked-to/issues/record-1");
    remove();
  });

  it("US2-5 the person page section asks for the items linked to that person", async () => {
    const remove = registerPolicyWatchSlots();
    const fetchImpl = answer({ items: [], moreNotShown: false });
    await drawn("person", fetchImpl as unknown as typeof fetch);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe("/api/v1/policy-watch/linked-to/people/record-1");
    remove();
  });

  it("registers nothing for any other kind of page, and leaves nothing behind when removed", () => {
    const remove = registerPolicyWatchSlots();
    expect(recordPageSlotsOf("organisation").summarySections).toBeUndefined();
    remove();
    expect(recordPageSlotsOf("srih_issue").summarySections).toBeUndefined();
    expect(recordPageSlotsOf("person").summarySections).toBeUndefined();
  });
});
