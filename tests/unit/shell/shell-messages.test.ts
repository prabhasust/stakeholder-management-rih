// F-010 FR-008, FR-012 to FR-016, NFR-UX-09, NFR-UX-10: the exact words the shell shows when something is not as expected.
import { describe, expect, it } from "vitest";
import { SHELL_MESSAGES } from "../../../apps/web/src/shared/shell/shell-messages";

describe("shell messages (data-model.md section 4)", () => {
  it("has the exact text of each message", () => {
    expect(SHELL_MESSAGES.hubUnavailable.text).toBe("The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.");
    expect(SHELL_MESSAGES.notFound.text).toBe("We can't find that page. Check the address or go to Home.");
    expect(SHELL_MESSAGES.pageFault.text).toBe("Something went wrong on this page. Try again, or go to Home.");
    expect(SHELL_MESSAGES.notReadyYet.text).toBe("This part of the hub is not ready yet. Go to Home.");
    expect(SHELL_MESSAGES.homeEmpty.text).toBe("There is nothing on your Home page yet. Go to a page in the menu.");
  });

  it("names the action of each message", () => {
    expect(SHELL_MESSAGES.hubUnavailable.actions).toEqual(["Try again"]);
    expect(SHELL_MESSAGES.notFound.actions).toEqual(["Go to Home"]);
    expect(SHELL_MESSAGES.pageFault.actions).toEqual(["Try again", "Go to Home"]);
    expect(SHELL_MESSAGES.notReadyYet.actions).toEqual(["Go to Home"]);
    expect(SHELL_MESSAGES.homeEmpty.actions).toEqual(["Open the menu"]);
    expect(SHELL_MESSAGES.privacyNotice.actions).toEqual(["I understand"]);
  });

  it("has the sentence that tells the user to read the privacy notice", () => {
    expect(SHELL_MESSAGES.privacyNotice.text).toBe("Read the notice to continue.");
  });

  const all = Object.entries(SHELL_MESSAGES);

  it("holds no technical word, stack trace, record identifier or code", () => {
    for (const [name, message] of all) {
      const text = [message.text, ...message.actions].join(" ");
      expect(text, name).not.toMatch(/scope|persona/i);
      expect(text, name).not.toMatch(/\bat \S+ \(\S+:\d+:\d+\)/);
      expect(text, name).not.toMatch(/\b[A-Z]{2,}-\d{2,}\b/);
      expect(text, name).not.toMatch(/\b[1-5]\d\d\b/);
      expect(text, name).not.toMatch(/[A-Z_]{5,}/);
    }
  });

  it("has an action label that says what happens, never OK or Submit alone", () => {
    for (const [name, message] of all) {
      for (const action of message.actions) expect(action.toLowerCase(), name).not.toMatch(/^(ok|submit)$/);
    }
  });

  it("speaks to the user: it says you or your, or it is an instruction", () => {
    for (const [name, message] of all) {
      expect(message.text, name).toMatch(/\b(you|your|try|go|check|read|open)\b/i);
    }
  });
});
