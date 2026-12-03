// @vitest-environment jsdom
// T083 (F-010 FR-022, NFR-PRV-06, threats P-02, P-03, P-05; I4: Escape records no acceptance and hub content stays
// hidden). What a person sees around the privacy notice in the shell.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PrivacyNotice } from "../../../../apps/web/src/features/shell/components/PrivacyNotice";
import { Shell } from "../../../../apps/web/src/features/shell/components/Shell";
import type { ShellSession } from "../../../../apps/web/src/features/shell/hooks/useShellSession";
import { allowedItemKeys } from "../../../../packages/navigation-catalogue";
import { installDialogStandIn, pressEscapeOn } from "../../../helpers/dialog-stand-in";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

const settings = webSettingsFixture("simulated");
const session: ShellSession = {
  view: { displayName: "Synthetic Person", roles: ["engager"] },
  allowedItemKeys: allowedItemKeys(["engager"], settings.shell.navigation),
  environmentMode: "simulated",
};
const status = <div data-testid="status-strip">Mode: simulated</div>;

function renderShell() {
  return render(<Shell settings={settings} session={session} onSignOut={() => {}} status={status} />);
}

/** Nothing of the hub: no name, role, navigation or page content. */
function expectNoHubContent() {
  expect(screen.queryByTestId("hub-content")).toBeNull();
  expect(screen.queryByTestId("shell-navigation")).toBeNull();
  expect(screen.queryByTestId("page-area")).toBeNull();
  expect(screen.queryByTestId("user-menu-button")).toBeNull();
  expect(document.body.textContent).not.toContain("Synthetic Person");
}

beforeAll(installDialogStandIn);
beforeEach(() => window.history.replaceState({}, "", "/"));
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("the privacy notice on the first sign-in on this browser", () => {
  it("opens as a modal dialog headed 'Privacy notice', with the status strip and no hub content behind it", () => {
    renderShell();
    const notice = screen.getByTestId("privacy-notice");
    expect(notice.tagName).toBe("DIALOG");
    expect(notice.hasAttribute("open")).toBe(true);
    expect(screen.getByRole("heading", { name: "Privacy notice" })).toBeTruthy();
    expect(screen.getByTestId("status-strip")).toBeTruthy();
    expectNoHubContent();
  });

  it("Escape closes it, records nothing, and leaves only the strip and the 'Read the notice to continue.' panel", () => {
    renderShell();
    pressEscapeOn(screen.getByTestId("privacy-notice"));
    expect(screen.getByTestId("privacy-notice").hasAttribute("open")).toBe(false);
    expect(window.localStorage.getItem("srih.privacyNoticeSeen")).toBeNull();
    const panel = screen.getByTestId("privacy-notice-panel");
    expect(panel.querySelector("p")!.textContent).toBe("Read the notice to continue.");
    expect(panel.querySelectorAll("a, button")).toHaveLength(1);
    expect(screen.getByTestId("status-strip")).toBeTruthy();
    expectNoHubContent();
  });

  it("the panel's one action opens the notice again", () => {
    renderShell();
    pressEscapeOn(screen.getByTestId("privacy-notice"));
    fireEvent.click(screen.getByTestId("privacy-notice-panel").querySelector("button")!);
    expect(screen.getByTestId("privacy-notice").hasAttribute("open")).toBe(true);
  });

  it("'I understand' writes the mark and shows the shell", () => {
    renderShell();
    fireEvent.click(screen.getByTestId("privacy-notice-accept"));
    expect(window.localStorage.getItem("srih.privacyNoticeSeen")).toBe("yes");
    expect(screen.getByTestId("hub-content")).toBeTruthy();
    expect(screen.getByTestId("privacy-notice").hasAttribute("open")).toBe(false);
  });

  it("does not open on a later sign-in on the same browser", () => {
    window.localStorage.setItem("srih.privacyNoticeSeen", "yes");
    renderShell();
    expect(screen.getByTestId("hub-content")).toBeTruthy();
    expect(screen.getByTestId("privacy-notice").hasAttribute("open")).toBe(false);
  });

  it("with localStorage blocked, opens at every sign-in", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    const first = renderShell();
    fireEvent.click(screen.getByTestId("privacy-notice-accept"));
    expect(screen.getByTestId("hub-content")).toBeTruthy();
    first.unmount();
    renderShell();
    expect(screen.getByTestId("privacy-notice").hasAttribute("open")).toBe(true);
    expectNoHubContent();
  });

  it("the footer's Privacy notice opens the same text once the shell shows", () => {
    window.localStorage.setItem("srih.privacyNoticeSeen", "yes");
    renderShell();
    fireEvent.click(screen.getByTestId("footer-privacy"));
    const notice = screen.getByTestId("privacy-notice");
    expect(notice.hasAttribute("open")).toBe(true);
    expect(notice.textContent).toContain(settings.shell.privacyNotice.value.split("\n")[0]);
  });
});

describe("PrivacyNotice", () => {
  it("shows the notice as text, one paragraph per block, and carries the Placeholder label in the UST fixture", () => {
    const content = { value: "First part <b>bold</b>.\n\nSecond part.", status: "placeholder" as const };
    render(<PrivacyNotice open content={content} onAccept={() => {}} onDismiss={() => {}} />);
    const notice = screen.getByTestId("privacy-notice");
    expect(notice.querySelector("b")).toBeNull();
    const paragraphs = [...notice.querySelectorAll("p")].map((p) => p.textContent);
    expect(paragraphs).toEqual(["First part <b>bold</b>.", "Second part."]);
    expect(screen.getByTestId("placeholder-label").textContent).toBe("Placeholder");
  });

  it("has no Placeholder label for a value the client has set", () => {
    render(<PrivacyNotice open content={{ value: "Notice.", status: "client_value" }} onAccept={() => {}} onDismiss={() => {}} />);
    expect(screen.queryByTestId("placeholder-label")).toBeNull();
  });
});
