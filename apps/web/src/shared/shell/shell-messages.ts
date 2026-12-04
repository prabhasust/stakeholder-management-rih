// The words the shell shows when something is not as expected (F-010 FR-008, FR-012 to FR-016; data-model.md section 4).
// Plain language, about Year 8 reading level; a named reviewer checks it at G5. No code, no technical term, no record
// identifier. The refused page's text is in refused-message.ts because it names roles.

export interface ShellMessage {
  text: string;
  /** The labels of the buttons or links that go with the message. */
  actions: string[];
}

export const SHELL_MESSAGES = {
  hubUnavailable: {
    text: "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.",
    actions: ["Try again"],
  },
  // F-009 (CR-F009-01): the backend answered 503 because it cannot confirm the person's access (FR-010).
  accessUnconfirmed: {
    text: "We can't confirm your access right now. Try again in a few minutes.",
    actions: ["Try again"],
  },
  notFound: {
    text: "We can't find that page. Check the address or go to Home.",
    actions: ["Go to Home"],
  },
  pageFault: {
    text: "Something went wrong on this page. Try again, or go to Home.",
    actions: ["Try again", "Go to Home"],
  },
  notReadyYet: {
    text: "This part of the hub is not ready yet. Go to Home.",
    actions: ["Go to Home"],
  },
  // PROPOSAL: S1 sets the real Home content (OI-04). This wording stands in until then (DG-09).
  homeEmpty: {
    text: "There is nothing on your Home page yet. Go to a page in the menu.",
    actions: ["Open the menu"],
  },
  // The notice text itself is a profile setting (shell.privacyNotice). This is the sentence around it.
  // It is not yet in data-model.md section 4; see implementation-notes.md for the plan change it needs.
  privacyNotice: {
    text: "Read the notice to continue.",
    actions: ["I understand"],
  },
  // The panel that stands in place of the hub after the notice is closed without "I understand" (T083, decision I4).
  privacyNoticePanel: {
    text: "Read the notice to continue.",
    actions: ["Read the notice"],
  },
} as const satisfies Record<string, ShellMessage>;
