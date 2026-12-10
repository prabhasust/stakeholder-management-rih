// F-024 T041 (TS-19 security part; FR-006, FR-015, NFR-SEC-D08, T-05, T-06): what the content door sends with a file.
// The bytes are never read or turned into markup by the hub (FR-006), so the safety is in the headers and in what is
// never served:
// - every reply carries Content-Security-Policy sandbox, X-Content-Type-Options nosniff and Cache-Control no-store;
// - a stored file name with quotes, line breaks or other characters cannot break out of Content-Disposition;
// - a file whose name ends in a deny-listed extension (html, svg, js ...) is never served, whatever was stored.
import { describe, expect, it } from "vitest";
import { contentReplyHeaders, mayServeFile } from "../../services/bff/src/documents/content-reply";
import { DENIED_EXTENSIONS } from "../../services/bff/src/documents/document-settings";

describe("TS-19 the content reply headers (NFR-SEC-D08)", () => {
  it("nfr_sec_d08 every reply is sandboxed, not sniffed and not cached, inline or as a download", () => {
    for (const disposition of ["inline", "attachment"] as const) {
      const headers = contentReplyHeaders("Briefing note.pdf", disposition);
      expect(headers["content-security-policy"]).toBe("sandbox");
      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["cache-control"]).toContain("no-store");
      expect(headers["content-disposition"].startsWith(disposition)).toBe(true);
    }
  });

  it("t_05 a stored name with quotes, line breaks and other characters stays inside one Content-Disposition value", () => {
    const planted = "a\"; filename=evil.html\r\nX-Injected: yesé.txt";
    const value = contentReplyHeaders(planted, "attachment")["content-disposition"];
    expect(value).not.toMatch(/[\r\n]/);
    expect(value).not.toContain("filename=evil.html");
    expect(value.length).toBeLessThanOrEqual(300);
    // The exact name is still given, encoded, so the browser saves it under its own name.
    expect(value).toContain(`filename*=UTF-8''${encodeURIComponent(planted)}`);
  });

  it("t_06 a file named with a deny-listed extension is never served, in any letter case", () => {
    expect(DENIED_EXTENSIONS.length).toBeGreaterThan(0);
    for (const extension of DENIED_EXTENSIONS) {
      expect(mayServeFile(`planted.${extension}`), extension).toBe(false);
      expect(mayServeFile(`planted.${extension.toUpperCase()}`), extension).toBe(false);
    }
    expect(mayServeFile("letter.docx")).toBe(true);
    expect(mayServeFile("paper.pdf")).toBe(true);
  });
});
