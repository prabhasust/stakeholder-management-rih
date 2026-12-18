// F-022 T035 (FR-018, FR-019, BRU-06; T-WORD-01): the one "wording to use" function. It gives the current approved version of a
// position, and nothing for a position that has none (never approved, or retired), whatever drafts there are. No AI writes or
// approves a position (SB-06): this only reads.
import { describe, expect, it } from "vitest";
import { wordingToUseOf } from "../../services/bff/src/positions/wording-to-use";

const version = (id: string, number: number, status: string, body: string, title = `Title ${number}`) => ({ id, versionNumber: number, status, body, proposedTitle: title });

describe("T035 wording to use", () => {
  it("fr_018 gives the current approved version's wording and title, not a later draft's", () => {
    const position = { id: "p", status: "approved", currentApprovedVersion: "v3", title: "Approved title" };
    const versions = [version("v2", 2, "approved", "old"), version("v3", 3, "approved", "current"), version("v4", 4, "draft", "DRAFT PHRASE")];
    expect(wordingToUseOf(position, versions)).toEqual({ versionId: "v3", number: 3, wording: "current", title: "Approved title" });
  });

  it("fr_018 gives nothing for a never-approved position, even with an open draft", () => {
    expect(wordingToUseOf({ id: "p", status: "never-approved", title: "T" }, [version("v1", 1, "draft", "DRAFT PHRASE")])).toBeUndefined();
  });

  it("fr_018 gives nothing for a retired position: its approved versions are history only", () => {
    expect(wordingToUseOf({ id: "p", status: "retired", currentApprovedVersion: undefined, title: "T" }, [version("v1", 1, "approved", "was approved")])).toBeUndefined();
  });

  it("fr_018 gives nothing when the current version is not among the versions the caller may open", () => {
    expect(wordingToUseOf({ id: "p", status: "approved", currentApprovedVersion: "v3", title: "T" }, [version("v2", 2, "approved", "old")])).toBeUndefined();
  });

  it("fr_018 never gives a version that is not approved, even when the position row names it", () => {
    expect(wordingToUseOf({ id: "p", status: "approved", currentApprovedVersion: "v4", title: "T" }, [version("v4", 4, "draft", "DRAFT PHRASE")])).toBeUndefined();
  });
});
