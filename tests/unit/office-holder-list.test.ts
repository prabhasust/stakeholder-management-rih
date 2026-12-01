// Office-holder list reader tests (format only) for FR-009, FR-014, FR-015 and FR-020.
import { describe, expect, it } from "vitest";
import { OfficeHolderListError, TEST_LIST_MARKER, parseOfficeHolderList } from "../../data/synthetic/office-holder-list";

function failureOf(text: string | Buffer, kind: "test list" | "supplied list" = "supplied list"): OfficeHolderListError {
  try {
    parseOfficeHolderList(text, kind);
  } catch (error) {
    if (error instanceof OfficeHolderListError) return error;
    throw error;
  }
  throw new Error("expected the reader to refuse the list");
}

describe("FR-009 office-holder list format", () => {
  it("reads entries after the header, skipping comments and blank lines, with CRLF ends", () => {
    const text = "# a comment\r\nname,organisation\r\n\r\nAda Example,Org One\r\n# another\r\nBo Sample,Org Two\r\n";
    const list = parseOfficeHolderList(text, "supplied list");
    expect(list.entries.map((entry) => entry.name)).toEqual(["Ada Example", "Bo Sample"]);
    expect(list.entries.map((entry) => entry.lineNumber)).toEqual([4, 6]);
  });

  it("reads quoted fields with commas and doubled quotes", () => {
    const text = 'name,organisation\n"Example, Ada","Org ""One"", Branch"\n';
    const list = parseOfficeHolderList(text, "supplied list");
    expect(list.entries[0]).toMatchObject({ name: "Example, Ada", organisation: 'Org "One", Branch' });
  });

  it("FR-020 counts entries with an empty organisation", () => {
    const text = "name,organisation\nAda Example,\nBo Sample\nCy Test,Org\n";
    const list = parseOfficeHolderList(text, "supplied list");
    expect(list.entriesWithNoOrganisation).toBe(2);
    expect(list.entries[0].organisation).toBeNull();
  });
});

describe("FR-020 office-holder list refusals", () => {
  it("refuses an empty list", () => {
    expect(failureOf("name,organisation\n").message).toBe("supplied-list-empty");
    expect(failureOf("").message).toBe("supplied-list-empty");
  });

  it("names the line, and only the line, of a wrong header", () => {
    expect(failureOf("# note\nfull name,org\nAda Example,Org\n").message).toBe("supplied-list-line-invalid line 2");
  });

  it("names the line of a wrong field count, bad quoting or an empty name", () => {
    expect(failureOf("name,organisation\nAda,Org,Extra\n").message).toBe("supplied-list-line-invalid line 2");
    expect(failureOf('name,organisation\n"Ada,Org\n').message).toBe("supplied-list-line-invalid line 2");
    expect(failureOf("name,organisation\nAda Example,Org\n  ,Org\n").message).toBe("supplied-list-line-invalid line 3");
  });

  it("refuses a file over 5 MiB, over 20,000 entries or with a line over 512 characters", () => {
    expect(failureOf(Buffer.alloc(5 * 1024 * 1024 + 1, "a")).message).toBe("supplied-list-unreadable");
    const manyEntries = `name,organisation\n${Array.from({ length: 20001 }, (_, index) => `Person ${index},O`).join("\n")}\n`;
    expect(failureOf(manyEntries).message).toBe("supplied-list-unreadable");
    expect(failureOf(`name,organisation\n${"a".repeat(513)},Org\n`).message).toBe("supplied-list-unreadable");
  });

  it("holds no line content in any error message", () => {
    const secretLine = "Zeta Quillfeather,Org,Extra";
    const messages = [failureOf(`name,organisation\n${secretLine}\n`).message, failureOf(`name,organisation\n${"Zq".repeat(300)},Org\n`).message];
    for (const message of messages) expect(message).not.toMatch(/Quillfeather|Zq/);
  });

  it("refuses a test list without the marker line", () => {
    expect(failureOf("name,organisation\nAda Example,Org\n", "test list").message).toBe("test-list-marker-missing");
    expect(() => parseOfficeHolderList(`${TEST_LIST_MARKER}\nname,organisation\nAda Example,Org\n`, "test list")).not.toThrow();
  });
});
