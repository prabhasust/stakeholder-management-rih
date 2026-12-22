// F-045 T052 (T-SUG-01, T-SUG-09; FR-006, NFR-PRV-02, FS-REG-07, US2-1, US2-10; data-model.md section 3): the suggestion rule, with fake readers.
// The rule is pure: the readers hand it what the caller may open (the real ones run as the caller through F-006), and it works out the
// people and Open issues to suggest for each watch item. Synthetic names only.
//   - Organisations: exact name after trimming (DEC-F045-09) plus every unit under them at any depth.
//   - People: external, active, state active, in those organisations and in the item's scope.
//   - Issues: Open, state active, in the item's scope, linked by an active link to one of those people.
//   - Targets with a decision row or an active link are removed. People by full name, issues by title, 50 of each, `moreNotShown` if cut.
import { describe, expect, it } from "vitest";
import {
  PERSON_FIELDS_READ, suggestionsForItems,
  type IssueRow, type OrganisationRow, type PersonIssueLink, type PersonRow, type SuggestionItem, type SuggestionReaders, type TargetOfItem,
} from "../../../services/bff/src/policy-watch/suggestion-rule";

const NETWORK = "network";
const ITEM: SuggestionItem = { id: "item-1", organisationName: "City Directorate", scope: NETWORK };

const organisation = (id: string, name: string, parentOrganisation: string | null = null): OrganisationRow => ({ id, name, parentOrganisation });
const person = (id: string, over: Partial<PersonRow> = {}): PersonRow => ({
  id, fullName: `Person ${id}`, organisation: "org-a", personType: "external", personStatus: "active", state: "active", scope: NETWORK, ...over,
});
const issue = (id: string, over: Partial<IssueRow> = {}): IssueRow => ({ id, title: `Issue ${id}`, status: "open", state: "active", scope: NETWORK, ...over });

interface Fakes {
  organisations?: OrganisationRow[];
  people?: PersonRow[];
  links?: PersonIssueLink[];
  issues?: IssueRow[];
  decided?: TargetOfItem[];
  linked?: TargetOfItem[];
}

/** Fake readers that answer from lists and count their calls and the fields asked of a person. */
function readersOf(fakes: Fakes) {
  const calls = { organisations: 0, people: 0, issueLinks: 0, issues: 0, decided: 0, linked: 0 };
  const asked = { organisationIds: [] as string[], personIds: [] as string[], issueIds: [] as string[], itemIds: [] as string[], personFields: [] as readonly string[] };
  const readers: SuggestionReaders = {
    async organisations() { calls.organisations += 1; return { ok: true, value: fakes.organisations ?? [] }; },
    async people(organisationIds, fields) {
      calls.people += 1; asked.organisationIds = organisationIds; asked.personFields = fields;
      return { ok: true, value: (fakes.people ?? []).filter((row) => organisationIds.includes(row.organisation)) };
    },
    async issueLinks(personIds) {
      calls.issueLinks += 1; asked.personIds = personIds;
      return { ok: true, value: (fakes.links ?? []).filter((link) => personIds.includes(link.person)) };
    },
    async issues(issueIds) {
      calls.issues += 1; asked.issueIds = issueIds;
      return { ok: true, value: (fakes.issues ?? []).filter((row) => issueIds.includes(row.id)) };
    },
    async decidedTargets(itemIds) { calls.decided += 1; asked.itemIds = itemIds; return { ok: true, value: fakes.decided ?? [] }; },
    async linkedTargets() { calls.linked += 1; return { ok: true, value: fakes.linked ?? [] }; },
  };
  return { readers, calls, asked };
}

async function suggestedFor(fakes: Fakes, item: SuggestionItem = ITEM) {
  const { readers } = readersOf(fakes);
  const result = await suggestionsForItems([item], readers);
  if (!result.ok) throw new Error("the fake readers do not fail");
  return result.value.get(item.id)!;
}

const idsOf = (suggested: { people: Array<{ personId: string }>; issues: Array<{ issueId: string }> }) => ({
  people: suggested.people.map((entry) => entry.personId), issues: suggested.issues.map((entry) => entry.issueId),
});

const TREE = [organisation("org-a", "City Directorate"), organisation("org-a1", "Planning Unit", "org-a"), organisation("org-a2", "Rural Planning Team", "org-a1"), organisation("org-b", "City Directorate Extra")];

describe("T-SUG-01 organisations: exact trimmed name plus every unit at any depth (fr_006, FS-REG-07, DEC-F045-09)", () => {
  it("fr_006 people of the organisation and of its units, however deep, are suggested; a similar name is not", async () => {
    const suggested = await suggestedFor({
      organisations: TREE,
      people: [person("p-a"), person("p-a1", { organisation: "org-a1" }), person("p-a2", { organisation: "org-a2" }), person("p-b", { organisation: "org-b" })],
    });
    expect(idsOf(suggested).people).toEqual(["p-a", "p-a1", "p-a2"]);
  });

  it("fr_006 the item's organisation name is trimmed before it is compared, and the match is exact otherwise (case counts)", async () => {
    const fakes = { organisations: TREE, people: [person("p-a")] };
    expect(idsOf(await suggestedFor(fakes, { ...ITEM, organisationName: "  City Directorate \n" })).people).toEqual(["p-a"]);
    expect(idsOf(await suggestedFor(fakes, { ...ITEM, organisationName: "city directorate" })).people).toEqual([]);
    expect(idsOf(await suggestedFor(fakes, { ...ITEM, organisationName: "City" })).people).toEqual([]);
  });

  it("fr_006 the organisation name of each person shown is the name of the organisation they are in", async () => {
    const suggested = await suggestedFor({ organisations: TREE, people: [person("p-a1", { organisation: "org-a1" })] });
    expect(suggested.people).toEqual([{ personId: "p-a1", fullName: "Person p-a1", organisationName: "Planning Unit" }]);
  });
});

describe("T-SUG-01 people (fr_006)", () => {
  it("fr_006 only external, active people whose record is active and in the item's scope", async () => {
    const suggested = await suggestedFor({
      organisations: TREE,
      people: [
        person("p-ok"),
        person("p-internal", { personType: "internal" }),
        person("p-inactive", { personStatus: "inactive" }),
        person("p-archived", { state: "archived" }),
        person("p-retail", { scope: "retail-facing" }),
        person("p-both", { scope: "network-and-retail-facing" }),
      ],
    });
    expect(idsOf(suggested).people).toEqual(["p-ok"]);
  });

  it("fr_006 a hub-wide item suggests only hub-wide people, and a Network item never a hub-wide one", async () => {
    const people = [person("p-hub", { scope: "hub-wide" }), person("p-net")];
    expect(idsOf(await suggestedFor({ organisations: TREE, people }, { ...ITEM, scope: "hub-wide" })).people).toEqual(["p-hub"]);
    expect(idsOf(await suggestedFor({ organisations: TREE, people })).people).toEqual(["p-net"]);
  });

  it("nfr_prv_02 only organisation, personType, personStatus, state and scope are asked of a person besides the name shown, and nothing else is copied", async () => {
    const { readers, asked } = readersOf({ organisations: TREE, people: [{ ...person("p-a"), sentiment: "positive", workEmail: "someone@example.test" } as PersonRow] });
    const result = await suggestionsForItems([ITEM], readers);
    expect([...asked.personFields].sort()).toEqual(["fullName", "organisation", "personStatus", "personType", "positionTitle", "scope", "state"]);
    expect([...PERSON_FIELDS_READ].sort()).toEqual([...asked.personFields].sort());
    if (!result.ok) throw new Error("not expected");
    expect(JSON.stringify(result.value.get(ITEM.id))).not.toMatch(/sentiment|workEmail|someone@example/);
  });
});

describe("T-SUG-01 Open issues (fr_006)", () => {
  const people = [person("p-1"), person("p-2")];

  it("fr_006 an Open issue linked to a suggested person is suggested; Closed, archived, other-scope and unlinked issues are not", async () => {
    const suggested = await suggestedFor({
      organisations: TREE, people,
      links: [{ person: "p-1", issue: "i-ok" }, { person: "p-2", issue: "i-closed" }, { person: "p-1", issue: "i-archived" }, { person: "p-1", issue: "i-retail" }, { person: "p-outside", issue: "i-elsewhere" }],
      issues: [issue("i-ok"), issue("i-closed", { status: "closed" }), issue("i-archived", { state: "archived" }), issue("i-retail", { scope: "retail-facing" }), issue("i-elsewhere"), issue("i-unlinked")],
    });
    expect(idsOf(suggested).issues).toEqual(["i-ok"]);
    expect(suggested.issues[0]).toEqual({ issueId: "i-ok", title: "Issue i-ok", issueStatus: "open" });
  });

  it("fr_006 an issue linked to two suggested people is shown once", async () => {
    const suggested = await suggestedFor({ organisations: TREE, people, links: [{ person: "p-1", issue: "i-1" }, { person: "p-2", issue: "i-1" }], issues: [issue("i-1")] });
    expect(idsOf(suggested).issues).toEqual(["i-1"]);
  });

  it("fr_006 people linked only to Closed issues give people only (T-SUG-09)", async () => {
    const suggested = await suggestedFor({ organisations: TREE, people, links: [{ person: "p-1", issue: "i-c" }, { person: "p-2", issue: "i-c" }], issues: [issue("i-c", { status: "closed" })] });
    expect(idsOf(suggested)).toEqual({ people: ["p-1", "p-2"], issues: [] });
  });

  it("fr_006 no people means no suggestion at all, and no issue is read (T-SUG-09)", async () => {
    const { readers, calls } = readersOf({ organisations: TREE, people: [], links: [{ person: "p-x", issue: "i-1" }], issues: [issue("i-1")] });
    const result = await suggestionsForItems([ITEM], readers);
    if (!result.ok) throw new Error("not expected");
    expect(result.value.get(ITEM.id)).toEqual({ people: [], issues: [], moreNotShown: false });
    expect(calls.issueLinks + calls.issues).toBe(0);
  });

  it("fr_006 an organisation the caller cannot open gives no suggestion (the reader returned none)", async () => {
    const suggested = await suggestedFor({ organisations: [], people });
    expect(suggested).toEqual({ people: [], issues: [], moreNotShown: false });
  });
});

describe("T-SUG-01 decided and linked targets are removed (fr_006, fr_007)", () => {
  const fakes: Fakes = {
    organisations: TREE, people: [person("p-1"), person("p-2"), person("p-3")],
    links: [{ person: "p-1", issue: "i-1" }, { person: "p-1", issue: "i-2" }, { person: "p-1", issue: "i-3" }],
    issues: [issue("i-1"), issue("i-2"), issue("i-3")],
  };

  it("fr_007 a target with a decision row of either outcome is removed, for the item it was decided on only", async () => {
    const suggested = await suggestedFor({ ...fakes, decided: [{ watchItem: "item-1", targetKind: "person", target: "p-2" }, { watchItem: "item-1", targetKind: "issue", target: "i-1" }, { watchItem: "item-other", targetKind: "issue", target: "i-3" }] });
    expect(idsOf(suggested)).toEqual({ people: ["p-1", "p-3"], issues: ["i-2", "i-3"] });
  });

  it("fr_007 a target already linked to the item by an active link is removed (a link with no decision row too, DEC-F045-23)", async () => {
    const suggested = await suggestedFor({ ...fakes, linked: [{ watchItem: "item-1", targetKind: "person", target: "p-3" }, { watchItem: "item-1", targetKind: "issue", target: "i-2" }] });
    expect(idsOf(suggested)).toEqual({ people: ["p-1", "p-2"], issues: ["i-1", "i-3"] });
  });
});

describe("T-SUG-01 order and limit of 50 (fr_006, DEC-F045-13)", () => {
  const many = (count: number) => Array.from({ length: count }, (_, at) => String(at).padStart(3, "0"));

  it("fr_006 people are ordered by full name and issues by title, whatever order they were read in", async () => {
    const suggested = await suggestedFor({
      organisations: TREE,
      people: [person("p-3", { fullName: "Charlie Example" }), person("p-1", { fullName: "Alex Example" }), person("p-2", { fullName: "Blake Example" })],
      links: [{ person: "p-1", issue: "i-b" }, { person: "p-1", issue: "i-a" }], issues: [issue("i-b", { title: "Beta matter" }), issue("i-a", { title: "Alpha matter" })],
    });
    expect(idsOf(suggested)).toEqual({ people: ["p-1", "p-2", "p-3"], issues: ["i-a", "i-b"] });
  });

  it("fr_006 at most 50 people and 50 issues are shown, the first by name and title, and moreNotShown says the rest are cut", async () => {
    const ids = many(55);
    const suggested = await suggestedFor({
      organisations: TREE, people: ids.map((id) => person(`p-${id}`, { fullName: `Person ${id}` })),
      links: ids.map((id) => ({ person: "p-000", issue: `i-${id}` })), issues: ids.map((id) => issue(`i-${id}`, { title: `Issue ${id}` })),
    });
    expect(suggested.people).toHaveLength(50);
    expect(suggested.issues).toHaveLength(50);
    expect(suggested.people[0].personId).toBe("p-000");
    expect(suggested.people[49].personId).toBe("p-049");
    expect(suggested.moreNotShown).toBe(true);
  });

  it("fr_006 exactly 50 of each is not a cut", async () => {
    const ids = many(50);
    const suggested = await suggestedFor({ organisations: TREE, people: ids.map((id) => person(`p-${id}`)), links: ids.map((id) => ({ person: "p-000", issue: `i-${id}` })), issues: ids.map((id) => issue(`i-${id}`)) });
    expect([suggested.people.length, suggested.issues.length, suggested.moreNotShown]).toEqual([50, 50, false]);
  });
});

describe("T-SUG-01 one read of each kind for a whole page, not one per row (fr_006)", () => {
  it("fr_006 three items of two organisations are answered with one call to each reader, each asked for every item and organisation at once", async () => {
    const { readers, calls, asked } = readersOf({
      organisations: [...TREE, organisation("org-c", "Energy Branch")], people: [person("p-a"), person("p-c", { organisation: "org-c" })],
      links: [{ person: "p-a", issue: "i-1" }], issues: [issue("i-1")],
    });
    const items: SuggestionItem[] = [ITEM, { id: "item-2", organisationName: "City Directorate", scope: NETWORK }, { id: "item-3", organisationName: "Energy Branch", scope: NETWORK }];
    const result = await suggestionsForItems(items, readers);
    if (!result.ok) throw new Error("not expected");
    expect(calls).toEqual({ organisations: 1, people: 1, issueLinks: 1, issues: 1, decided: 1, linked: 1 });
    expect(asked.itemIds).toEqual(["item-1", "item-2", "item-3"]);
    expect([...asked.organisationIds].sort()).toEqual(["org-a", "org-a1", "org-a2", "org-c"]);
    expect(idsOf(result.value.get("item-1")!)).toEqual({ people: ["p-a"], issues: ["i-1"] });
    expect(idsOf(result.value.get("item-2")!)).toEqual({ people: ["p-a"], issues: ["i-1"] });
    expect(idsOf(result.value.get("item-3")!)).toEqual({ people: ["p-c"], issues: [] });
  });

  it("fr_006 an item list that is empty reads nothing", async () => {
    const { readers, calls } = readersOf({});
    const result = await suggestionsForItems([], readers);
    expect(result).toEqual({ ok: true, value: new Map() });
    expect(Object.values(calls).reduce((sum, count) => sum + count, 0)).toBe(0);
  });

  it("fr_006 a reader that fails gives the failure and no suggestions (nothing is half shown)", async () => {
    const { readers } = readersOf({ organisations: TREE, people: [person("p-a")] });
    const failure = { status: "failure", error: { category: "unavailable" } } as never;
    const result = await suggestionsForItems([ITEM], { ...readers, async people() { return { ok: false, failure }; } });
    expect(result).toEqual({ ok: false, failure });
  });
});
