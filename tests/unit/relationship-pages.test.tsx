// @vitest-environment jsdom
// F-025 T069, T076, T083 (FR-011 to FR-016): the three screens read from their doors and draw what comes back. The filters go to the
// door as the query; a tab moves between the list and the map without a reload; the heat map takes owner and role only; the
// needs-attention page reads 50 and shows Show more when the backend has a next page. The browser run against the answer key is
// tests/e2e/relationship-priority.spec.ts, relationship-heat-map.spec.ts and relationship-needs-attention.spec.ts.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RelationshipScreens from "../../apps/web/src/features/relationships/RelationshipScreens";
import { RelationshipSessionProvider } from "../../apps/web/src/features/relationships/relationship-session-provider";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";
import type { RegisterClient } from "../../apps/web/src/features/register/register-client";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";

const ID = (n: number) => `0000000${n}-0000-4000-8000-000000000000`;
const ref = (n: number, name: string) => ({ kind: "person", id: ID(n), name, sensitivity: "general" }) as const;
const row = (n: number, name: string) => ({
  position: n, stakeholder: ref(n, name), organisation: null, relationshipStatus: "steady", primaryOwner: null, latestAssessedOn: "2026-11-27T01:00:00.000Z",
});

let requests: string[];
let answers: Record<string, () => unknown>;
beforeEach(() => {
  requests = [];
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.setAttribute("open", ""); };
  window.history.replaceState(null, "", "/priority-map");
  answers = {};
});
afterEach(cleanup);

function show(page: "list" | "map" | "heat-map" | "needs-attention") {
  const fetchImpl = (async (path: string) => {
    requests.push(path);
    const key = Object.keys(answers).find((prefix) => path.startsWith(prefix));
    return new Response(JSON.stringify(key === undefined ? {} : answers[key]()), { status: 200, headers: { "Content-Type": "application/json" } });
  }) as unknown as typeof fetch;
  const register = {
    listStakeholders: vi.fn(async () => ({ cards: [], pageSize: 100 })),
    listReferenceValues: vi.fn(async () => ({ values: [{ id: "r1", name: "Policy setter", active: true }] })),
  } as unknown as RegisterClient;
  return render(
    <RelationshipSessionProvider signIn={{ getToken: async () => "token", fetchImpl }}>
      <RegisterSessionProvider client={register} user={{ id: "u1", displayName: "Test User" }}>
        <RelationshipScreens page={page} />
      </RegisterSessionProvider>
    </RelationshipSessionProvider>,
  );
}

describe("the priority list page", () => {
  it("fr_011 reads the list, shows the heading and the view tabs, and says the filters in words", async () => {
    answers["/api/v1/relationships/priority"] = () => ({ assessmentAccess: true, settingsReady: true, rows: [row(1, "Test Person One")], pageSize: 50, total: 1, complete: true });
    show("list");
    await screen.findByRole("heading", { name: "Priority list (1)" });
    expect(requests[0]).toBe("/api/v1/relationships/priority?pageSize=50");
    const tabs = within(screen.getByTestId("relationship-tabs"));
    expect(tabs.getAllByRole("link").map((link) => link.textContent)).toEqual(["Map", "Heat map", "Needs attention"]);
    expect(tabs.getByText("List").getAttribute("aria-current")).toBe("page");
    expect(screen.getByTestId("priority-filter-words").textContent).toBe("No filters.");
  });

  it("fr_011 sends a chosen filter to the door and says it in words", async () => {
    answers["/api/v1/relationships/priority"] = () => ({ assessmentAccess: true, settingsReady: true, rows: [], pageSize: 50, total: 0, complete: true });
    show("list");
    await screen.findByText(RELATIONSHIP_WORDS.M09);
    fireEvent.change(screen.getByRole("combobox", { name: "Relationship status" }), { target: { value: "cooling" } });
    await waitFor(() => expect(requests.at(-1)).toBe("/api/v1/relationships/priority?relationshipStatus=cooling&pageSize=50"));
    expect(screen.getByTestId("priority-filter-words").textContent).toBe("Filters: Relationship status Cooling.");
  });

  it("fr_011 shows Show more when there is a next page and adds the next page's rows", async () => {
    answers["/api/v1/relationships/priority"] = () => (requests.at(-1)?.includes("cursor")
      ? { assessmentAccess: true, settingsReady: true, rows: [row(2, "Test Person Two")], pageSize: 50, total: 2, complete: true }
      : { assessmentAccess: true, settingsReady: true, rows: [row(1, "Test Person One")], pageSize: 50, total: 2, complete: true, nextCursor: "c1" });
    show("list");
    await screen.findByRole("heading", { name: "Priority list (2)" });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Show more" })); });
    await waitFor(() => expect(screen.getAllByTestId("priority-row")).toHaveLength(2));
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("fr_007 a caller without the profile sees M-07 and nothing else", async () => {
    answers["/api/v1/relationships/priority"] = () => ({ assessmentAccess: false, settingsReady: true, rows: [], pageSize: 50 });
    show("list");
    await screen.findByText(RELATIONSHIP_WORDS.M07);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("fr_012 the address ?view=map shows the map, reading the map door with the same filters", async () => {
    window.history.replaceState(null, "", "/priority-map?view=map");
    answers["/api/v1/relationships/priority/map"] = () => ({ assessmentAccess: true, settingsReady: true, points: [], total: 0, complete: true });
    show("map");
    await screen.findByRole("heading", { name: "Priority map (0)" });
    expect(requests[0]).toBe("/api/v1/relationships/priority/map");
    expect(within(screen.getByTestId("relationship-tabs")).getByText("Map").getAttribute("aria-current")).toBe("page");
  });

  it("fr_011 a failed read shows F-013's words and Try again", async () => {
    answers["/api/v1/relationships/priority"] = () => { throw new Error("nothing"); };
    const fetchImpl = (async () => new Response(JSON.stringify({ type: "urn:srih:problem:unavailable", title: "x", status: 503, requestId: ID(1) }), { status: 503 })) as unknown as typeof fetch;
    render(
      <RelationshipSessionProvider signIn={{ getToken: async () => "token", fetchImpl }}>
        <RegisterSessionProvider client={{ listStakeholders: async () => ({ cards: [], pageSize: 100 }), listReferenceValues: async () => ({ values: [] }) } as unknown as RegisterClient} user={{ id: "u1", displayName: "Test User" }}>
          <RelationshipScreens page="list" />
        </RegisterSessionProvider>
      </RelationshipSessionProvider>,
    );
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

describe("the heat map page", () => {
  it("fr_013 reads the heat map with owner and role only, and offers no relationship status filter", async () => {
    answers["/api/v1/relationships/heat-map"] = () => ({ assessmentAccess: true, complete: true, rows: [] });
    show("heat-map");
    await screen.findByText(RELATIONSHIP_WORDS.M09);
    expect(requests[0]).toBe("/api/v1/relationships/heat-map");
    expect(screen.queryByRole("combobox", { name: "Relationship status" })).toBeNull();
    expect(screen.getByRole("combobox", { name: "Role" })).toBeTruthy();
    fireEvent.change(screen.getByRole("combobox", { name: "Role" }), { target: { value: "r1" } });
    await waitFor(() => expect(requests.at(-1)).toBe("/api/v1/relationships/heat-map?role=r1"));
  });
});

describe("the needs-attention page", () => {
  const item = (n: number, name: string) => ({ stakeholder: ref(n, name), owned: n === 1, reasons: [{ kind: "no-contact", days: 70 + n }] });

  it("fr_015 reads 50 and lists the items, M-11 when there are none", async () => {
    answers["/api/v1/relationships/needs-attention"] = () => ({ settingsReady: true, items: [item(1, "Test Person One")], pageSize: 50, total: 1, complete: true });
    show("needs-attention");
    await screen.findByRole("heading", { name: "Needs attention (1)" });
    expect(requests[0]).toBe("/api/v1/relationships/needs-attention?pageSize=50");
    cleanup();
    answers["/api/v1/relationships/needs-attention"] = () => ({ settingsReady: true, items: [], pageSize: 50, total: 0, complete: true });
    show("needs-attention");
    await screen.findByText(RELATIONSHIP_WORDS.M11);
  });

  it("fr_015 shows M-12 when a setting is missing", async () => {
    answers["/api/v1/relationships/needs-attention"] = () => ({ settingsReady: false, items: [], pageSize: 50 });
    show("needs-attention");
    await screen.findByText(RELATIONSHIP_WORDS.M12);
  });

  it("fr_015 Show more reads the next page by its cursor and adds it", async () => {
    answers["/api/v1/relationships/needs-attention"] = () => (requests.at(-1)?.includes("cursor=c1")
      ? { settingsReady: true, items: [item(2, "Test Person Two")], pageSize: 50, total: 2, complete: true }
      : { settingsReady: true, items: [item(1, "Test Person One")], pageSize: 50, total: 2, complete: true, nextCursor: "c1" });
    show("needs-attention");
    await screen.findByRole("heading", { name: "Needs attention (2)" });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Show more" })); });
    await waitFor(() => expect(screen.getAllByTestId("needs-attention-row")).toHaveLength(2));
  });
});
