// @vitest-environment jsdom
// F-050 T014 (FR-017, FR-018, SC-004, NFR-AI-06, NFR-UX-04, BRU-02, FS-REG-10): the trust strip of FS §9.3. It says, in
// this order, how sensitive the record is, who can see it, where it came from and whether a person has checked it.
// The words are the contract's (data-model.md sections 3.2 and 3.3).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TrustStrip } from "./TrustStrip";

afterEach(cleanup);

const facts = {
  whoCanSee: "People in the first team area can see this.",
  source: "hub" as const,
  sourceLink: null,
  checked: "entered" as const,
  unverified: false,
  aiSuggestedFields: [] as string[],
};

const strip = () => screen.getByRole("region", { name: "About this record" });
/** The strip's visible parts, in the order they are read. */
const partsOf = (element: HTMLElement) => [...element.querySelectorAll("[data-trust-part]")].map((part) => part.getAttribute("data-trust-part"));

describe("the strip is a named region with its four parts in order", () => {
  it("fr_017 is the region 'About this record' and shows sensitivity, who can see, source and checked in that order", () => {
    render(<TrustStrip sensitivity="general" trust={facts} />);
    expect(partsOf(strip())).toEqual(["sensitivity", "who-can-see", "source", "checked"]);
  });

  it("fr_017 the Unverified word follows the checked part while the record is unverified, and is absent otherwise", () => {
    render(<TrustStrip sensitivity="general" trust={{ ...facts, unverified: true, checked: "not-checked" }} />);
    expect(partsOf(strip())).toEqual(["sensitivity", "who-can-see", "source", "checked", "unverified"]);
    expect(within(strip()).getByText("Unverified")).toBeTruthy();
    cleanup();
    render(<TrustStrip sensitivity="general" trust={facts} />);
    expect(within(strip()).queryByText("Unverified")).toBeNull();
  });
});

describe("(a) sensitivity", () => {
  it.each([
    ["sensitive", "Sensitive", true],
    ["restricted", "Ministerial – restricted", true],
    ["general", "General", false],
  ] as const)("fr_017 %s shows %s, with a lock only when it is %s", (level, words, hasLock) => {
    render(<TrustStrip sensitivity={level} trust={facts} />);
    const part = strip().querySelector("[data-trust-part='sensitivity']") as HTMLElement;
    expect(part.textContent).toContain(words);
    expect(part.querySelector("[data-icon='lock']") !== null).toBe(hasLock);
  });

  it("fr_017 a level that cannot be read shows the most restrictive badge and never General (constitution P7)", () => {
    render(<TrustStrip sensitivity="not-a-level" trust={facts} />);
    expect(strip().textContent).toContain("Ministerial – restricted");
    expect(strip().textContent).not.toContain("General");
    cleanup();
    render(<TrustStrip sensitivity={undefined as unknown as string} trust={facts} />);
    expect(strip().textContent).toContain("Ministerial – restricted");
  });
});

describe("(b) who can see it", () => {
  it("fr_017 shows the phrase as text, and renders markup as characters", () => {
    render(<TrustStrip sensitivity="general" trust={{ ...facts, whoCanSee: "People in <b>x</b> can see this." }} />);
    const part = strip().querySelector("[data-trust-part='who-can-see']") as HTMLElement;
    expect(part.textContent).toContain("People in <b>x</b> can see this.");
    expect(part.querySelector("b")).toBeNull();
  });
});

describe("(c) source", () => {
  it.each([
    ["hub", "Entered in the hub"],
    ["directory", "From the directory"],
    ["email", "From an email"],
    ["calendar", "From a calendar meeting"],
    ["imported", "Imported"],
  ] as const)("fr_017 %s says %s, with an icon that is hidden from screen readers", (source, words) => {
    render(<TrustStrip sensitivity="general" trust={{ ...facts, source }} />);
    const part = strip().querySelector("[data-trust-part='source']") as HTMLElement;
    expect(part.textContent).toContain(words);
    expect(part.querySelector("[aria-hidden='true']")).not.toBeNull();
  });

  it("fr_017 a source link is shown only when the backend sent one, and says what it opens", () => {
    render(<TrustStrip sensitivity="general" trust={facts} />);
    expect(within(strip()).queryByRole("link")).toBeNull();
    cleanup();
    render(<TrustStrip sensitivity="general" trust={{ ...facts, source: "email", sourceLink: { table: "interaction", id: "5eed0003-0000-4000-8000-000000005003" } }} />);
    const link = within(strip()).getByRole("link");
    expect(link.getAttribute("href")).toBe("/records/interaction/5eed0003-0000-4000-8000-000000005003");
    expect(link.getAttribute("aria-label")).toMatch(/^Open source: /);
  });
});

describe("(d) checked by a person", () => {
  it.each([
    ["confirmed", "Confirmed by a person"],
    ["entered", "Entered by a person"],
    ["not-checked", "Not checked by a person"],
  ] as const)("fr_018 %s says %s", (checked, words) => {
    render(<TrustStrip sensitivity="general" trust={{ ...facts, checked }} />);
    expect((strip().querySelector("[data-trust-part='checked']") as HTMLElement).textContent).toContain(words);
  });

  it("fr_018 ai-suggested says 'AI-suggested, not yet confirmed' and carries the AI label", () => {
    render(<TrustStrip sensitivity="general" trust={{ ...facts, checked: "ai-suggested", aiSuggestedFields: ["summary"] }} />);
    const part = strip().querySelector("[data-trust-part='checked']") as HTMLElement;
    expect(part.textContent).toContain("AI-suggested, not yet confirmed");
    expect(part.querySelector("[data-icon='ai']")).not.toBeNull();
  });
});

describe("what the strip never shows", () => {
  it("fs_reg_10 holds no person's name and never the word scope, in any case", () => {
    for (const checked of ["ai-suggested", "confirmed", "entered", "not-checked"] as const) {
      for (const source of ["hub", "directory", "email", "calendar", "imported"] as const) {
        render(<TrustStrip sensitivity="restricted" trust={{ ...facts, checked, source, unverified: true }} />);
        expect(strip().textContent ?? "", `${checked} ${source}`).not.toMatch(/scope/i);
        cleanup();
      }
    }
  });
});
