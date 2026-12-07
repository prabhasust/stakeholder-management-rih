// @vitest-environment jsdom
// T051 (F-010 FR-022, NFR-ARC-10, threats T-03, T-20): the footer shows the profile's values and labels placeholders.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Footer } from "../../../../apps/web/src/features/shell/components/Footer";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

afterEach(cleanup);

function footerWith(helpValue: { value: string; status: "placeholder" | "client_value" }, onOpenPrivacyNotice = () => {}) {
  const settings = webSettingsFixture("simulated");
  const shell = { ...settings.shell, help: helpValue };
  return render(<Footer shell={shell} buildVersion="1.2.3" onOpenPrivacyNotice={onOpenPrivacyNotice} />);
}

describe("Footer", () => {
  it("shows Help, the support contact, a Privacy notice button, the version and the Acknowledgement of Country", () => {
    const settings = webSettingsFixture("simulated");
    render(<Footer shell={settings.shell} buildVersion="1.2.3" onOpenPrivacyNotice={() => {}} />);
    expect(screen.getByTestId("footer-help")).toBeTruthy();
    expect(screen.getByTestId("footer-support").textContent).toContain(settings.shell.supportContact.value);
    expect(screen.getByRole("button", { name: "Privacy notice" })).toBeTruthy();
    expect(screen.getByTestId("footer-version").textContent).toContain("1.2.3");
    expect(screen.getByTestId("footer-acknowledgement").textContent).toContain(settings.shell.acknowledgementOfCountry.value);
  });

  it("shows a placeholder Help as text only, with no link, and the Placeholder label", () => {
    footerWith({ value: "https://help.example.invalid", status: "placeholder" });
    const help = screen.getByTestId("footer-help");
    expect(help.querySelector("a")).toBeNull();
    expect(help.hasAttribute("href")).toBe(false);
    expect(help.querySelector('[data-testid="placeholder-label"]')?.textContent).toBe("Placeholder");
  });

  it("shows a client Help value as a link that opens safely in a new tab", () => {
    footerWith({ value: "https://help.example.invalid/guide", status: "client_value" });
    const link = screen.getByTestId("footer-help").querySelector("a");
    expect(link?.getAttribute("href")).toBe("https://help.example.invalid/guide");
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toContain("noopener");
    expect(link?.getAttribute("rel")).toContain("noreferrer");
  });

  it("shows a client Help value that is not a web address as text, never as a link (T-20)", () => {
    footerWith({ value: "javascript:alert(1)", status: "client_value" });
    expect(screen.getByTestId("footer-help").querySelector("a")).toBeNull();
  });

  it("creates no element from a value that holds markup", () => {
    footerWith({ value: "<img src=x onerror=alert(1)>", status: "client_value" });
    expect(document.querySelector("footer img")).toBeNull();
    expect(screen.getByTestId("footer-help").textContent).toContain("<img src=x onerror=alert(1)>");
  });

  // F-051 T018 (design-system.md 2, cause C10; coordinator review item 6): one quiet line, then the Acknowledgement of
  // Country, and "Placeholder" shown once as a note rather than after every value. Each value is still marked for a
  // screen reader, so F-010 FR-022's "placeholders marked as such" holds for every reader.
  it("shows Help, the support contact, Privacy notice and the version on one line, with the acknowledgement below it", () => {
    const settings = webSettingsFixture("simulated");
    render(<Footer shell={settings.shell} buildVersion="local" onOpenPrivacyNotice={() => {}} />);
    const line = screen.getByTestId("footer-line");
    for (const part of ["footer-help", "footer-support", "footer-privacy", "footer-version"]) expect(line.querySelector(`[data-testid="${part}"]`)).not.toBeNull();
    expect(line.querySelector('[data-testid="footer-acknowledgement"]')).toBeNull();
  });

  it("shows the word Placeholder once, as a note, and keeps each value's mark for a screen reader only", () => {
    const settings = webSettingsFixture("simulated");
    render(<Footer shell={settings.shell} buildVersion="local" onOpenPrivacyNotice={() => {}} />);
    expect(screen.getAllByTestId("footer-placeholder-note")).toHaveLength(1);
    expect(screen.getByTestId("footer-placeholder-note").textContent).toBe("Placeholder text; the client sets these.");
    const marks = screen.getAllByTestId("placeholder-label");
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) expect(mark.closest(".visually-hidden")).not.toBeNull();
  });

  it("shows no placeholder note when the client has set every value", () => {
    const settings = webSettingsFixture("simulated");
    const set = { value: "Set by the client", status: "client_value" as const };
    const shell = { ...settings.shell, help: set, supportContact: set, acknowledgementOfCountry: set };
    render(<Footer shell={shell} buildVersion="local" onOpenPrivacyNotice={() => {}} />);
    expect(screen.queryByTestId("footer-placeholder-note")).toBeNull();
  });

  it("opens the privacy notice from the Privacy notice button", () => {
    const open = vi.fn();
    footerWith({ value: "x", status: "placeholder" }, open);
    fireEvent.click(screen.getByRole("button", { name: "Privacy notice" }));
    expect(open).toHaveBeenCalledTimes(1);
  });
});
