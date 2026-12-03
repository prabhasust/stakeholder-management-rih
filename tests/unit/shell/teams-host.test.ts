// @vitest-environment jsdom
// T086 (F-010 FR-028, threat T-11): the values a Teams tab puts in the address. Each is checked against a fixed list;
// anything else is ignored. `page` names a catalogue item and is never used as a path. The values are read once and kept
// for the session; sign-out clears them.
import { afterEach, describe, expect, it } from "vitest";
import { clearSessionMarks } from "../../../apps/web/src/shared/shell/browser-marks";
import { readTeamsHost } from "../../../apps/web/src/shared/shell/teams-host";

afterEach(() => window.sessionStorage.clear());

describe("readTeamsHost", () => {
  it("is a plain browser with the default theme and no page when the address has none of the values", () => {
    expect(readTeamsHost("")).toEqual({ host: "browser", theme: "default", page: null });
  });

  it("accepts host=teams", () => {
    expect(readTeamsHost("?host=teams").host).toBe("teams");
  });

  it.each(["default", "dark", "contrast"] as const)("accepts theme=%s", (theme) => {
    expect(readTeamsHost(`?host=teams&theme=${theme}`).theme).toBe(theme);
  });

  it.each(["Dark", "light", "url(x)", "", "dark;}"])("ignores theme=%s", (theme) => {
    expect(readTeamsHost(`?host=teams&theme=${encodeURIComponent(theme)}`).theme).toBe("default");
  });

  it.each(["TEAMS", "outlook", "", "teams "])("ignores host=%s", (host) => {
    expect(readTeamsHost(`?host=${encodeURIComponent(host)}`).host).toBe("browser");
  });

  it("accepts page only when it names a catalogue item, and gives the item key, never a path", () => {
    expect(readTeamsHost("?host=teams&page=stakeholders").page).toBe("stakeholders");
    expect(readTeamsHost("?host=teams&page=admin").page).toBe("admin");
  });

  it.each(["//evil.example", "/stakeholders", "https://evil.example/", "stakeholders/ABC", "javascript:alert(1)", "toString", "__proto__"])(
    "ignores page=%s, so the address goes nowhere",
    (page) => {
      expect(readTeamsHost(`?host=teams&page=${encodeURIComponent(page)}`).page).toBeNull();
    },
  );

  it("keeps host and theme in sessionStorage as srih.host and srih.teamsTheme, and reads them back later", () => {
    readTeamsHost("?host=teams&theme=dark");
    expect(window.sessionStorage.getItem("srih.host")).toBe("teams");
    expect(window.sessionStorage.getItem("srih.teamsTheme")).toBe("dark");
    // A page move inside the tab drops the query; the values stay for the session.
    expect(readTeamsHost("")).toEqual({ host: "teams", theme: "dark", page: null });
  });

  it("does not keep page: it is used once, when the tab opens", () => {
    readTeamsHost("?host=teams&page=stakeholders");
    expect(readTeamsHost("").page).toBeNull();
  });

  it("writes nothing for a plain browser address", () => {
    readTeamsHost("?theme=dark");
    expect(window.sessionStorage.length).toBe(0);
  });

  it("ignores a stored value that is not on the list", () => {
    window.sessionStorage.setItem("srih.host", "elsewhere");
    window.sessionStorage.setItem("srih.teamsTheme", "neon");
    expect(readTeamsHost("")).toEqual({ host: "browser", theme: "default", page: null });
  });

  it("sign-out clears both values", () => {
    readTeamsHost("?host=teams&theme=contrast");
    clearSessionMarks();
    expect(window.sessionStorage.getItem("srih.host")).toBeNull();
    expect(window.sessionStorage.getItem("srih.teamsTheme")).toBeNull();
  });
});
