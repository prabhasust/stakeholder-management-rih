// @vitest-environment jsdom
// F-051 T014 (TS-08, TS-09; FR-039 to FR-042, FR-055 as amended by FR-064): the Home page. Tiles show only where the
// role and a built page allow them; the rows show designed empty states until a feature registers a card; the two
// type charts and the stat strip come from one count read and never show a partial or invented number.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RegisterClient } from "../../../register/register-client";
import { registerRegisterPages } from "../../../register/register-registrations";
import { RegisterSessionProvider } from "../../../register/register-session";
import { registerHomeCard } from "../../../../shared/records/home-card-registry";
import { RecordsSessionProvider } from "../../../../shared/records/records-context";
import { RecordsProblem, type ProblemKind, type RecordsClient, type TrustFacts } from "../../../../shared/records/records-client";
import { formatDateTime } from "../../../../shared/format/date-time";
import { greetingOf } from "./greeting";
import { HomePage } from "./HomePage";
import { HomeWaitingCard } from "./HomeRowCards";
import { countByWeek, scaleTop } from "./HomeTrend";

const trust: TrustFacts = { whoCanSee: "Your team", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const type = (name: string) => ({ id: "7b0b6f2e-1c1a-4f55-9a51-2f8b1f0d9c01", name });
const COUNTS = {
  stakeholders: { total: 4, groups: [{ organisationType: type("Office"), count: 3 }, { organisationType: null, count: 1 }] },
  organisations: { total: 2, groups: [{ organisationType: type("Agency"), count: 2 }] },
};

let removePages: () => void;
const removers: Array<() => void> = [];
beforeEach(() => { removePages = registerRegisterPages(); });
afterEach(() => {
  cleanup();
  removePages();
  removers.splice(0).forEach((remove) => remove());
});

/** Draws Home and waits for the board, which is loaded on demand. */
async function renderHome(read: () => Promise<unknown> = async () => COUNTS, allowedKeys: string[] = ["stakeholders", "organisations"]) {
  const countsByOrganisationType = vi.fn(read);
  const client = { countsByOrganisationType } as unknown as RegisterClient;
  render(
    <RegisterSessionProvider client={client} user={{ id: "u", displayName: "Yumi Example" }}>
      <HomePage allowedKeys={allowedKeys} appName="Stakeholder hub" />
    </RegisterSessionProvider>,
  );
  await screen.findByRole("region", { name: "Open risks" });
  return countsByOrganisationType;
}

const card = (name: string) => screen.getByRole("region", { name });
const failing = (kind: ProblemKind) => async () => { throw new RecordsProblem(kind); };

describe("the greeting", () => {
  // The three clock cases are checked by the theme tests under tests/unit/shell.
  it("has no name when the session holds none", () => {
    expect(greetingOf(new Date("2026-11-30T22:00:00Z"), "  ")).toBe("Good morning");
  });
});

describe("tiles", () => {
  it("shows only the tiles whose page is built and allowed, with none disabled and no hero button", async () => {
    await renderHome(undefined, ["stakeholders", "interactions", "briefings"]);
    expect(screen.getByTestId("home-tile-find-a-stakeholder").closest("a")?.getAttribute("href")).toBe("/stakeholders");
    expect(screen.queryByTestId("home-tile-log-an-interaction")).toBeNull();
    expect(screen.queryByTestId("home-tile-prepare-a-briefing")).toBeNull();
    expect(screen.queryByRole("button", { name: "Log an interaction" })).toBeNull();
  });

  it("shows no tile and no empty box for a user with none", async () => {
    await renderHome(undefined, []);
    expect(screen.queryByTestId("home-tiles")).toBeNull();
  });
});

describe("rows with nothing registered", () => {
  // Each block's header says its area in a small word above the title (the list-view look, owner 15 Dec 2026).
  it.each([
    ["Needs your attention", "Relationships", "Overdue items and records due for review will appear here."],
    ["Recent interactions", "Interactions", "Your recent interactions with stakeholders will appear here."],
    ["Due soon", "Commitments", "Commitments due in the next 7 days will appear here."],
    ["Recent changes", "Records", "Interactions, commitments, issues and risks that change will appear here."],
    ["To confirm", "Capture", "Meetings and emails the hub captures for you to confirm will appear here."],
    ["Upcoming engagement", "Interactions", "Your next meetings with stakeholders will appear here."],
    ["Weekly digest", "Briefings", "A weekly summary of what changed will appear here."],
    ["Open risks", "Risks", "Risks you may open will be counted here by how likely and how serious they are."],
  ])("%s shows its sentence, no number, no link and no arrow", async (title, area, sentence) => {
    await renderHome();
    const found = card(title);
    expect(found.textContent).toBe(`${area}${title}${sentence}`);
    expect(within(found).queryByRole("link")).toBeNull();
    expect(within(found).queryByRole("button")).toBeNull();
  });
});

describe("To confirm lists the waiting capture items", () => {
  // Owner, 15 Dec 2026: the block lists the first waiting items like the other rows, with the count of all of them.
  const waitingItem = (n: number) => ({
    id: `00000000-0000-4000-8000-00000000000${n}`, title: `Captured email ${n}`, href: `/capture-inbox/00000000-0000-4000-8000-00000000000${n}`, kindWord: "Email", icon: "email" as const,
    date: new Date(Date.now() - n * 60 * 60 * 1000).toISOString(), marks: n === 1 ? ["Automatic reply"] : [],
  });

  it("shows two of the first five, the count of all 19, each opening its review, and the way to the inbox", async () => {
    const load = async () => ({ total: 19, atLeast: false, linkWords: "Open capture inbox", href: "/capture-inbox", items: [1, 2, 3, 4, 5].map(waitingItem) });
    render(<HomeWaitingCard load={load} />);
    const block = await screen.findByRole("region", { name: "To confirm" });
    await within(block).findByRole("link", { name: "Captured email 1" });
    expect(block.textContent).toContain("19 items · Showing 2");
    expect(within(block).getByRole("link", { name: "Captured email 1" }).getAttribute("href")).toBe("/capture-inbox/00000000-0000-4000-8000-000000000001");
    expect(within(block).getByText("Automatic reply")).toBeTruthy();
    expect(within(block).getByRole("link", { name: "Open capture inbox" }).getAttribute("href")).toBe("/capture-inbox");
    fireEvent.click(within(block).getByRole("button", { name: "Show 5 in To confirm" }));
    expect(within(block).getAllByRole("link", { name: /^Captured email/ })).toHaveLength(5);
    expect(block.textContent).toContain("19 items · Showing 5");
  });

  it("dismisses an item only after the user says yes, and drops it from the list and the count", async () => {
    // Owner, 15 Dec 2026: each waiting item has Confirm, which opens its review, and Dismiss, which asks first.
    const dismiss = vi.fn(async () => {});
    const load = async () => ({ total: 3, atLeast: false, linkWords: "Open capture inbox", href: "/capture-inbox", items: [1, 2, 3].map(waitingItem), dismiss });
    render(<HomeWaitingCard load={load} />);
    const block = await screen.findByRole("region", { name: "To confirm" });
    await within(block).findByRole("link", { name: "Captured email 1" });
    expect(within(block).getByRole("link", { name: "Confirm Captured email 1" }).getAttribute("href")).toBe("/capture-inbox/00000000-0000-4000-8000-000000000001");
    fireEvent.click(within(block).getByRole("button", { name: "Dismiss Captured email 1" }));
    expect(dismiss).not.toHaveBeenCalled();
    fireEvent.click(within(block).getByRole("button", { name: "Keep" }));
    fireEvent.click(within(block).getByRole("button", { name: "Dismiss Captured email 1" }));
    fireEvent.click(within(block).getByRole("button", { name: "Yes, dismiss" }));
    await within(block).findByText(/^2 items/);
    expect(dismiss).toHaveBeenCalledWith("00000000-0000-4000-8000-000000000001");
    expect(within(block).queryByRole("link", { name: "Captured email 1" })).toBeNull();
  });

  it("shows the empty sentence and no count when nothing is waiting", async () => {
    render(<HomeWaitingCard load={async () => undefined} />);
    const block = await screen.findByRole("region", { name: "To confirm" });
    await within(block).findByText("Meetings and emails the hub captures for you to confirm will appear here.");
    expect(block.textContent).not.toMatch(/\d/);
  });
});

describe("the first two entries and the arrow", () => {
  // Owner, 15 Dec 2026: a block shows two entries; the arrow at its top right opens the rest, and is there only when
  // there are more than two.
  const items = (count: number) => Array.from({ length: count }, (_, index) => ({ title: `Item ${index + 1}`, href: `/stakeholders?item=${index}`, trust }));
  const registerDueSoon = (count: number) => removers.push(registerHomeCard({ row: "due-soon", id: "arrow-card", load: async () => items(count) }));

  it("shows two of four entries, and the arrow opens all four and closes them again", async () => {
    registerDueSoon(4);
    await renderHome();
    const block = card("Due soon");
    await within(block).findByRole("link", { name: "Item 1" });
    expect(within(block).getAllByRole("link")).toHaveLength(2);
    expect(within(block).queryByRole("link", { name: "Item 3" })).toBeNull();
    expect(block.textContent).toContain("4 items · Showing 2");
    const arrow = within(block).getByRole("button", { name: "Show all 4 in Due soon" });
    expect(arrow.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(arrow);
    expect(within(block).getAllByRole("link")).toHaveLength(4);
    const close = within(block).getByRole("button", { name: "Show fewer in Due soon" });
    expect(close.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(close);
    expect(within(block).getAllByRole("link")).toHaveLength(2);
  });

  it.each([1, 2])("shows all %i entries and no arrow", async (count) => {
    registerDueSoon(count);
    await renderHome();
    const block = card("Due soon");
    await within(block).findByRole("link", { name: "Item 1" });
    expect(within(block).getAllByRole("link")).toHaveLength(count);
    expect(within(block).queryByRole("button")).toBeNull();
  });
});

describe("a registered card", () => {
  it("shows its item with the read's trust facts, and a title holding markup as plain text", async () => {
    removers.push(registerHomeCard({
      row: "due-soon", id: "test-card",
      load: async () => [{ title: "<b>Send</b> the pack", href: "/stakeholders", statusWord: "Due soon", sensitivity: "general", trust }],
    }));
    await renderHome();
    const link = await within(card("Due soon")).findByRole("link", { name: /Send/ });
    expect(link.textContent).toContain("<b>Send</b> the pack");
    expect(card("Due soon").textContent).toContain("Your team");
  });

  it("shows usual trust facts as icons alone, with the full words on hover and for a screen reader", async () => {
    // Owner, 15 Dec 2026: a usual value is its icon alone; a word shows only where a record differs.
    removers.push(registerHomeCard({ row: "due-soon", id: "test-card", load: async () => [{ title: "Send the pack", href: "/stakeholders", sensitivity: "general", trust }] }));
    await renderHome();
    await within(card("Due soon")).findByRole("link", { name: "Send the pack" });
    const facts = within(card("Due soon")).getByRole("region", { name: "About this record" });
    const source = facts.querySelector("[data-trust-part='source'] .short-fact")!;
    expect(source.getAttribute("title")).toBe("Entered in the hub");
    expect(within(source as HTMLElement).getByText("Entered in the hub").classList).toContain("visually-hidden");
    expect(facts.querySelector("[data-trust-part='who-can-see']")?.getAttribute("title")).toBe("Your team");
    expect(facts.querySelector("[data-trust-part='sensitivity']")?.getAttribute("title")).toBe("General");
    expect(facts.querySelector(":scope > [aria-hidden='true']")).toBeNull();
  });

  it("says a fact in a short word where the record differs from the usual", async () => {
    const unusual = { ...trust, source: "email" as const, checked: "not-checked" as const, unverified: true };
    removers.push(registerHomeCard({ row: "due-soon", id: "test-card", load: async () => [{ title: "Send the pack", href: "/stakeholders", sensitivity: "general", trust: unusual }] }));
    await renderHome();
    await within(card("Due soon")).findByRole("link", { name: "Send the pack" });
    const facts = within(card("Due soon")).getByRole("region", { name: "About this record" });
    expect(within(facts).getByText("Email").getAttribute("aria-hidden")).toBe("true");
    expect(within(facts).getByText("Unchecked").getAttribute("aria-hidden")).toBe("true");
    expect(facts.textContent).toContain("Unverified");
  });

  it("draws nothing and no text for a refused read, so the empty sentence stays", async () => {
    const load = vi.fn(failing("not_allowed"));
    removers.push(registerHomeCard({ row: "due-soon", id: "test-card", load }));
    await renderHome();
    await within(card("Due soon")).findByText("Commitments due in the next 7 days will appear here.");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("shows the general message in its own row only when its read is unavailable", async () => {
    removers.push(registerHomeCard({ row: "due-soon", id: "test-card", load: failing("unavailable") }));
    await renderHome();
    await within(card("Due soon")).findByText("Something went wrong getting these records. Try again.");
    expect(card("To confirm").textContent).not.toContain("Something went wrong");
  });

  it("says the kind of an item in a word beside its icon", async () => {
    removers.push(registerHomeCard({
      row: "due-soon", id: "test-card",
      load: async () => [{ title: "Send the pack", href: "/stakeholders", kind: "commitment", trust }],
    }));
    await renderHome();
    const chip = await within(card("Due soon")).findByText("Commitment");
    expect(chip.classList).toContain("kind-chip");
  });

  const scale = [1, 2, 3, 4, 5];
  const riskCells = (count: number) => scale.flatMap((likelihood) => scale.map((consequence) => ({ likelihood, consequence, count, bandWord: "Medium", tone: "cooling" as const })));
  const registerRisks = (count: number) => removers.push(registerHomeCard({ row: "open-risks", id: "risks", load: async () => ({ cells: riskCells(count), href: "/risks", notes: [] }) }));

  it("draws the 5 by 5 risk grid with a headline by band, each cell with risks a link to them, and a link to the register", async () => {
    registerRisks(1);
    await renderHome();
    const risks = card("Open risks");
    await within(risks).findByText("Likelihood 1, consequence 5: 1 risk, Medium");
    const cells = within(risks).getAllByRole("listitem").filter((item) => item.classList.contains("risk-cell"));
    expect(cells).toHaveLength(25);
    // Likelihood runs across and consequence up, so the first cell is likelihood 1, consequence 5.
    expect(cells[0].textContent).toContain("Likelihood 1, consequence 5");
    expect(cells[0].classList).toContain("home-tone-cooling");
    // Owner, 15 Dec 2026: the total and each band count lead the panel, and a cell opens its risks in the register.
    expect(risks.textContent).toContain("25 open risks");
    expect(within(within(risks).getByRole("list", { name: "Open risks by band" })).getByText("25 Medium")).toBeTruthy();
    expect(within(risks).getByRole("link", { name: "Likelihood 1, consequence 5: 1 risk, Medium. Show these risks" }).getAttribute("href"))
      .toBe("/risks?likelihood=1&consequence=5");
    expect(within(risks).getByRole("link", { name: "Open the risk register" }).getAttribute("href")).toBe("/risks");
  });

  it("links a band chip to the register filtered by that band when the band is known", async () => {
    const cells = riskCells(0).map((cell) => (cell.likelihood === 5 && cell.consequence === 5
      ? { ...cell, count: 2, bandWord: "High", tone: "risk" as const, bandId: "band-high" } : cell));
    removers.push(registerHomeCard({ row: "open-risks", id: "risks", load: async () => ({ cells, href: "/risks", notes: [] }) }));
    await renderHome();
    const chip = await within(card("Open risks")).findByRole("link", { name: "2 High" });
    expect(chip.getAttribute("href")).toBe("/risks?band=band-high");
    // A cell with no risks is not a link.
    expect(within(card("Open risks")).queryByRole("link", { name: /Likelihood 1, consequence 1/ })).toBeNull();
  });

  it("shows the empty state, no number and no link when the user may open no open risk", async () => {
    registerRisks(0);
    await renderHome();
    await within(card("Open risks")).findByText("Risks you may open will be counted here by how likely and how serious they are.");
    expect(card("Open risks").textContent).not.toMatch(/\d/);
    expect(within(card("Open risks")).queryByRole("link")).toBeNull();
  });
});

describe("the counts", () => {
  it("shows the register numbers and both rings with a key in words, percentages and totals, from one read", async () => {
    const read = await renderHome();
    await within(card("Stakeholders by organisation type")).findByText("Office");
    expect(card("Stakeholders by organisation type").textContent).toContain("Total 4");
    expect(card("Stakeholders by organisation type").textContent).toContain("Office3 (75%)");
    expect(card("Stakeholders by organisation type").textContent).toContain("No type set1 (25%)");
    expect(card("Organisations by type").textContent).toContain("Total 2");
    expect(screen.getByTestId("kpi-strip").textContent).toBe("Stakeholders4Organisations2");
    // The numbers sit in the top panel, a white bordered card (design-system.md 8; owner, 15 Dec 2026).
    expect(screen.getByTestId("kpi-strip").closest(".theme-card")).not.toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a user who may open none", async () => ({ stakeholders: { total: 0, groups: [] }, organisations: { total: 0, groups: [] } })],
    ["a refused read", failing("not_allowed")],
  ])("shows the same empty sentence for %s", async (_who, read) => {
    await renderHome(read);
    await within(card("Stakeholders by organisation type")).findByText("There are no records you can open to show here.");
  });

  it.each<ProblemKind>(["throttled", "unavailable"])("shows the general message in the two charts for %s", async (kind) => {
    await renderHome(failing(kind));
    await within(card("Organisations by type")).findByText(kind === "throttled"
      ? "The hub is busy right now. Try again in a minute."
      : "Something went wrong getting these records. Try again.");
    expect(screen.queryByTestId("kpi-strip")).toBeNull();
  });

  it("says there are too many to chart, links to the list and shows no number", async () => {
    await renderHome(failing("count_limit_reached"));
    const people = card("Stakeholders by organisation type");
    await within(people).findByText("There are too many records to chart here.");
    expect(within(people).getByRole("link", { name: "Open the stakeholder list" }).getAttribute("href")).toBe("/stakeholders");
    expect(within(card("Organisations by type")).getByRole("link", { name: "Open the organisation list" }).getAttribute("href")).toBe("/organisations");
    expect(people.textContent).not.toMatch(/\d/);
    expect(screen.queryByTestId("kpi-strip")).toBeNull();
  });
});

it("ends with the help line", async () => {
  await renderHome();
  expect(screen.getByTestId("home-help").textContent)
    .toBe("New here? Press Ctrl K to find a page or create a record. Ask your hub administrator if you can't see something you need.");
});

describe("Recent interactions and Upcoming engagement", () => {
  // design-system.md 10: one read of the interactions the user may open feeds both cards; the past goes to Recent and what
  // is still ahead goes to Upcoming, soonest first, with its date and time.
  const interaction = (n: number, subject: string, occurredAt: string) => ({
    id: `00000000-0000-4000-8000-0000000000c${n}`, table: "interaction", version: "1", displayName: subject,
    state: "active", sensitivity: "general", fields: { subject, occurredAt, status: "confirmed" }, maskedFields: [], allowedActions: [], trust,
  });
  const AHEAD = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const BEFORE = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  it("lists past interactions in Recent and future ones in Upcoming, from one read, each linked to its page", async () => {
    const records = [interaction(2, "Planning meeting next week", AHEAD), interaction(1, "Briefing on the network plan", BEFORE)];
    const listRecords = vi.fn(async () => ({ page: { records, pageSize: 25 }, startedAgain: false }));
    const client = { countsByOrganisationType: vi.fn(async () => COUNTS) } as unknown as RegisterClient;
    render(
      <RecordsSessionProvider session={{ client: { listRecords, getMyAccess: async () => ({ actions: {} }) } as unknown as RecordsClient, userId: "u" }}>
        <RegisterSessionProvider client={client} user={{ id: "u", displayName: "Yumi Example" }}>
          <HomePage allowedKeys={["stakeholders", "organisations"]} appName="Stakeholder hub" />
        </RegisterSessionProvider>
      </RecordsSessionProvider>,
    );
    await screen.findByRole("region", { name: "Open risks" });
    const recent = await within(card("Recent interactions")).findByRole("link", { name: "Briefing on the network plan" });
    expect(recent.getAttribute("href")).toBe("/interactions/00000000-0000-4000-8000-0000000000c1");
    expect(within(card("Recent interactions")).queryByText("Planning meeting next week")).toBeNull();
    const upcoming = await within(card("Upcoming engagement")).findByRole("link", { name: "Planning meeting next week" });
    expect(upcoming.getAttribute("href")).toBe("/interactions/00000000-0000-4000-8000-0000000000c2");
    expect(within(card("Upcoming engagement")).getByText(formatDateTime(AHEAD))).toBeTruthy();
    expect(within(card("Upcoming engagement")).queryByText("Your next meetings with stakeholders will appear here.")).toBeNull();
    // One read feeds both cards; the trend panel reads only the dates, with its own query.
    expect(listRecords.mock.calls.filter((call) => (call as unknown[])[1] !== undefined && ((call as unknown[])[1] as { fields: string[] }).fields.includes("subject"))).toHaveLength(1);
  });
});

describe("the weekly trend", () => {
  it("counts the past interactions into 13 weeks ending this week, leaving out later and older ones", () => {
    const now = new Date(2026, 11, 16, 12);
    const weeks = countByWeek([
      new Date(2026, 11, 15, 9).toISOString(),
      new Date(2026, 11, 14, 9).toISOString(),
      new Date(2026, 11, 13, 9).toISOString(),
      new Date(2026, 11, 20, 9).toISOString(),
      new Date(2026, 5, 1, 9).toISOString(),
    ], now);
    expect(weeks).toHaveLength(13);
    expect(weeks[12].start.getDay()).toBe(1);
    expect(weeks[12].count).toBe(2);
    expect(weeks[11].count).toBe(1);
    expect(weeks.reduce((sum, week) => sum + week.count, 0)).toBe(3);
  });

  it.each([[0, 4], [3, 4], [10, 12], [21, 24], [55, 60]])("puts the scale for a largest week of %i at %i, in four whole steps", (most, top) => {
    expect(scaleTop(most)).toBe(top);
  });
});
