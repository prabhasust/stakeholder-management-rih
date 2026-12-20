// F-025 CR-F025-08 (NFR-001, NFR-PERF-02, SC-007): F-014's contactOf reads the interactions the people are linked to
// first, in one read per 30 people, and tells F-006 who owns each draft before it reads the links. Without that, F-006
// reads one interaction per link (232 store calls for the needs-attention list against a budget of 62).
// The answer is unchanged: contact is a link date on a confirmed interaction the user may open.
//
// The reader is a small fake that records the order of its reads; no store is involved.
import { describe, expect, it } from "vitest";
import type { StoredRecord } from "../../connectors/record-store/port";
import { contactOf, lastContactByPerson } from "../../services/bff/src/register/register-facts";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

const ok = <T>(value: T) => Promise.resolve({ ok: true as const, value });
const row = (id: string, fields: Record<string, unknown> = {}): StoredRecord => ({ id, version: "1", ...fields });

const LINKS = [
  row("l-1", { person: "p-1", artefact: "i-1", linkDate: "2026-03-01" }),
  row("l-2", { person: "p-1", artefact: "i-draft", linkDate: "2026-06-01" }),
  row("l-3", { person: "p-2", artefact: "c-1", linkDate: "2026-05-01" }),
  row("l-4", { person: "p-2", artefact: "i-late", linkDate: "2026-04-01" }),
];
/** `i-late` is confirmed but the first read does not return it (as if its link were not active): it is asked for by id. */
const FIRST_READ = [row("i-1", { status: "confirmed" }), row("i-draft", { status: "draft", responsiblePerson: "u-1" })];
const BY_ID = [row("i-late", { status: "confirmed" })];

function recordingReader() {
  const reads: string[] = [];
  const reader = {
    request: {},
    listAll(table: string, query: { linkedPersonIn?: string[] }) {
      reads.push(`${table}:linked${query.linkedPersonIn?.length}`);
      return ok({ rows: FIRST_READ, complete: true });
    },
    listIn(table: string, field: string, values: readonly string[]) {
      reads.push(`${table}:${field}${values.length}`);
      if (table === "link") return ok(LINKS.filter((link) => values.includes(String(link.person))));
      return ok(BY_ID.filter((interaction) => values.includes(interaction.id)));
    },
  };
  return { reader: reader as unknown as RegisterReader, reads };
}

describe("contactOf (CR-F025-08)", () => {
  it("nfr_001 reads the linked interactions before the links, then asks by id only for the ones it was not given", async () => {
    const { reader, reads } = recordingReader();
    const contact = await contactOf(reader, ["p-1", "p-2"]);
    expect(contact.ok).toBe(true);
    expect(reads).toEqual(["interaction:linked2", "link:person2", "interaction:id2"]);
  });

  it("nfr_001 reads 65 people in three reads of the interactions, 30 at a time", async () => {
    const { reader, reads } = recordingReader();
    const people = Array.from({ length: 65 }, (_, index) => `p-${index + 1}`);
    await contactOf(reader, people);
    expect(reads.filter((read) => read.startsWith("interaction:linked"))).toEqual(["interaction:linked30", "interaction:linked30", "interaction:linked5"]);
  });

  it("fr_007 keeps the answer: last contact is the latest link date on a confirmed interaction, so a draft and a non-interaction do not count", async () => {
    const { reader } = recordingReader();
    const contact = await contactOf(reader, ["p-1", "p-2"]);
    if (!contact.ok) throw new Error("contactOf failed");
    const last = lastContactByPerson(contact.value);
    expect(last.get("p-1")).toBe("2026-03-01");
    expect(last.get("p-2")).toBe("2026-04-01");
  });

  it("nfr_001 makes no read for no people", async () => {
    const { reader, reads } = recordingReader();
    const contact = await contactOf(reader, []);
    expect(contact).toEqual({ ok: true, value: { links: [], interactions: [] } });
    expect(reads).toEqual([]);
  });
});
