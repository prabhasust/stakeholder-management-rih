// T019 (F-029; FR-007, NFR-INT-08, NFR-INT-13, NFR-RF-01, FS-ACC-04; data-model section 5): the name check, NCK-01 to NCK-07.
// The names come from one read of the `person` table as the asking user, through F-006's records gateway. A full name is
// matched whole, ignoring case; a given name alone is not a match. The read stops at 50 pages of 100 or at 5,000 ms, and then
// nothing is matched: the question gets `unavailable` and the reply class is `restricted`. Written before `name-check.ts`
// exists: it fails until T020. Synthetic names only (the one in the class cases, and invented ones).
//   T-NAME-01 (unit level) matching rules      T-NAME-05 the stop rules (51 pages, 5,000 ms, exactly 50 pages)
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../../../connectors/shared/result";
import {
  createNameCheck, NAME_READ_LIMITS, textNamesPerson, type PersonListPort,
} from "../../../services/bff/src/assistant-interface/name-check";

const FULL_NAME = (JSON.parse(readFileSync("data/synthetic/generated/con18-class-cases.json", "utf8")) as Array<{ personName?: string }>)
  .find((item) => item.personName !== undefined)!.personName!;
const [GIVEN_NAME, FAMILY_NAME] = FULL_NAME.split(" ");

type Page = { records: Array<{ id: string; version: string; fullName: string }>; nextCursor?: string };
type ListCall = { table: string; query: { fields?: string[]; pageSize?: number; cursor?: string } };

/** A person list of `pages` pages, each of `perPage` invented names, with `FULL_NAME` on page `namePage`. Every call is kept. */
function personList(pages: number, options: { namePage?: number; perPage?: number; delayMilliseconds?: number; fail?: boolean; refuse?: "not_allowed" | "not_found" } = {}) {
  const perPage = options.perPage ?? 100;
  const calls: ListCall[] = [];
  const port: PersonListPort = {
    async list(table, query) {
      calls.push({ table, query: { ...query } });
      if (options.delayMilliseconds) await new Promise((resolve) => setTimeout(resolve, options.delayMilliseconds));
      // F-006's own rule refused the read: the user's role may open no person at all (a hub administrator holds no record rights).
      if (options.refuse) return createFailureResult({ operation: "listRecords", category: options.refuse, durationMilliseconds: 0, retryCount: 0 });
      if (options.fail) return createFailureResult({ operation: "listRecords", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
      const page = query.cursor === undefined ? 1 : Number(query.cursor);
      const records = Array.from({ length: perPage }, (_unused, index) => ({
        id: `person-${page}-${index}`, version: "1",
        fullName: page === options.namePage && index === 0 ? FULL_NAME : `Invented Person${page}x${index}`,
      }));
      const result: Page = { records, ...(page < pages ? { nextCursor: String(page + 1) } : {}) };
      return createSuccessResult({ operation: "listRecords", value: result }) as ConnectorResult<Page>;
    },
  };
  return { port, calls };
}

afterEach(() => { vi.useRealTimers(); });

describe("T-NAME-01 (unit) [FR-007, NCK-02] a full name is matched whole, ignoring case", () => {
  it.each([
    ["lower case", FULL_NAME.toLowerCase()],
    ["upper case", FULL_NAME.toUpperCase()],
    ["mixed case", FULL_NAME.split("").map((letter, index) => (index % 2 === 0 ? letter.toLowerCase() : letter.toUpperCase())).join("")],
    ["more than one space between the words", `${GIVEN_NAME}    ${FAMILY_NAME}`],
    ["a tab or line break between the words", `${GIVEN_NAME}\t\n${FAMILY_NAME}`],
  ])("%s is found in a sentence", (_name, written) => {
    expect(textNamesPerson(`Please tell me about ${written} and the briefing.`, FULL_NAME)).toBe(true);
  });

  it("is found at the very start and end of the text, and beside punctuation", () => {
    expect(textNamesPerson(FULL_NAME, FULL_NAME)).toBe(true);
    expect(textNamesPerson(`${FULL_NAME}, the delegate.`, FULL_NAME)).toBe(true);
    expect(textNamesPerson(`(${FULL_NAME})`, FULL_NAME)).toBe(true);
    expect(textNamesPerson(`Met ${FULL_NAME}'s office`, FULL_NAME)).toBe(true);
  });

  it("a given name alone, or a family name alone, is not a match (NCK-04)", () => {
    expect(textNamesPerson(`Tell me about ${GIVEN_NAME}.`, FULL_NAME)).toBe(false);
    expect(textNamesPerson(`Tell me about ${FAMILY_NAME}.`, FULL_NAME)).toBe(false);
  });

  it("is not a match inside a longer word or number", () => {
    expect(textNamesPerson(`${FULL_NAME}son`, FULL_NAME)).toBe(false);
    expect(textNamesPerson(`x${FULL_NAME}`, FULL_NAME)).toBe(false);
    expect(textNamesPerson(`${FULL_NAME}2`, FULL_NAME)).toBe(false);
  });

  it("the words written in another order, or with a word between them, are not a match", () => {
    expect(textNamesPerson(`${FAMILY_NAME} ${GIVEN_NAME}`, FULL_NAME)).toBe(false);
    expect(textNamesPerson(`${GIVEN_NAME} Middle ${FAMILY_NAME}`, FULL_NAME)).toBe(false);
  });

  it("characters that mean something in a pattern are read as plain text", () => {
    expect(textNamesPerson("Ask Pat (O'Neil) now", "Pat (O'Neil)")).toBe(true);
    expect(textNamesPerson("Ask Patt ONeil now", "Pat (O'Neil)")).toBe(false);
    expect(textNamesPerson("anything at all", ".*")).toBe(false);
  });

  it("an empty name matches nothing", () => {
    expect(textNamesPerson("anything at all", "")).toBe(false);
    expect(textNamesPerson("anything at all", "   ")).toBe(false);
  });
});

describe("NCK-01, NCK-02, NCK-05 one read of the person table, as the asking user, shared by the question check and the reply check", () => {
  it("the limits are 100 a page, 50 pages and 5,000 ms (DEC-F029-13)", () => {
    expect(NAME_READ_LIMITS).toEqual({ pageSize: 100, maxPages: 50, maxMilliseconds: 5000 });
  });

  it("reads `fullName` of the `person` table, 100 at a time, through the port it is given (the user's own)", async () => {
    const { port, calls } = personList(2, { namePage: 2 });
    const check = createNameCheck(port);
    expect(await check.textNamesPerson(`Tell me about ${FULL_NAME}.`)).toBe("match");
    expect(calls.map((call) => call.table)).toEqual(["person", "person"]);
    expect(calls.map((call) => call.query.pageSize)).toEqual([100, 100]);
    expect(calls.every((call) => call.query.fields?.length === 1 && call.query.fields[0] === "fullName")).toBe(true);
    expect(calls.map((call) => call.query.cursor)).toEqual([undefined, "2"]);
  });

  it("answers no_match when the list was read and the text names no one on it", async () => {
    const { port } = personList(1);
    expect(await createNameCheck(port).textNamesPerson("A question that names nobody.")).toBe("no_match");
  });

  it("makes one read for the question check and the reply check together, however many texts are checked", async () => {
    const { port, calls } = personList(3, { namePage: 3 });
    const check = createNameCheck(port);
    expect(await check.textNamesPerson("The question text.")).toBe("no_match");
    expect(await check.textNamesPerson(`The answer text names ${FULL_NAME}.`)).toBe("match");
    expect(await check.names()).toMatchObject({ kind: "names" });
    expect(calls).toHaveLength(3);
  });

  it("checks calls made at the same moment with one read", async () => {
    const { port, calls } = personList(2);
    const check = createNameCheck(port);
    await Promise.all([check.textNamesPerson("one"), check.textNamesPerson("two"), check.names()]);
    expect(calls).toHaveLength(2);
  });

  it("keeps nothing between requests: a second check makes its own read", async () => {
    const { port, calls } = personList(1);
    await createNameCheck(port).textNamesPerson("one");
    await createNameCheck(port).textNamesPerson("two");
    expect(calls).toHaveLength(2);
  });

  it("makes no read until a text is checked", () => {
    const { port, calls } = personList(1);
    createNameCheck(port);
    expect(calls).toEqual([]);
  });

  it("a read that fails is unavailable, and nothing is matched", async () => {
    const { port } = personList(1, { fail: true });
    const check = createNameCheck(port);
    expect(await check.textNamesPerson(`Tell me about ${FULL_NAME}.`)).toBe("unavailable");
    expect(await check.names()).toEqual({ kind: "unavailable" });
  });

  it.each(["not_allowed", "not_found"] as const)("a read that F-006 refuses (%s) means the user may open nobody: an empty list, not unavailable (NCK-01)", async (category) => {
    const { port, calls } = personList(1, { refuse: category });
    const check = createNameCheck(port);
    expect(await check.names()).toEqual({ kind: "names", names: [] });
    expect(await check.textNamesPerson(`Tell me about ${FULL_NAME}.`)).toBe("no_match");
    expect(calls).toHaveLength(1);
  });
});

describe("T-NAME-05 [FR-007, NCK-06] the read stops at 50 pages or 5,000 ms and then nothing is matched", () => {
  it("exactly 50 pages is accepted, and a name on the last page is found", async () => {
    const { port, calls } = personList(50, { namePage: 50 });
    const check = createNameCheck(port);
    expect(await check.textNamesPerson(`Tell me about ${FULL_NAME}.`)).toBe("match");
    expect(calls).toHaveLength(50);
    const names = await check.names();
    expect(names.kind === "names" ? names.names.length : -1).toBe(5000);
  });

  it("51 pages (5,100 people, test only) stops after 50, gives unavailable, and matches no name, even one on page 1", async () => {
    const { port, calls } = personList(51, { namePage: 1 });
    const check = createNameCheck(port);
    expect(await check.textNamesPerson(`Tell me about ${FULL_NAME}.`)).toBe("unavailable");
    expect(calls).toHaveLength(50);
    expect(await check.names()).toEqual({ kind: "unavailable" });
  });

  it("a read slower than 5,000 ms stops, gives unavailable, and matches nothing", async () => {
    vi.useFakeTimers();
    const { port, calls } = personList(1, { namePage: 1, delayMilliseconds: 6000 });
    const outcome = createNameCheck(port).textNamesPerson(`Tell me about ${FULL_NAME}.`);
    await vi.advanceTimersByTimeAsync(5001);
    expect(await outcome).toBe("unavailable");
    expect(calls).toHaveLength(1);
  });

  it("a read that takes 4,000 ms, page by page, is still accepted", async () => {
    vi.useFakeTimers();
    const { port } = personList(1, { namePage: 1, delayMilliseconds: 4000 });
    const outcome = createNameCheck(port).textNamesPerson(`Tell me about ${FULL_NAME}.`);
    await vi.advanceTimersByTimeAsync(4001);
    expect(await outcome).toBe("match");
  });

  it("pages that are each quick but together pass 5,000 ms stop at the limit", async () => {
    vi.useFakeTimers();
    const { port, calls } = personList(50, { delayMilliseconds: 600 });
    const outcome = createNameCheck(port).textNamesPerson("Anything.");
    await vi.advanceTimersByTimeAsync(5001);
    expect(await outcome).toBe("unavailable");
    expect(calls.length).toBeLessThan(50);
  });
});
