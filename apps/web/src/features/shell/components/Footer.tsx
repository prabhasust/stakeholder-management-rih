// The footer (F-010 FR-022, NFR-ARC-10, threat T-20): Help, support contact, the privacy notice, the version and the
// Acknowledgement of Country, all from the profile. A value the client has not set is a placeholder.
// A Help value becomes a link only when the client has set it and it is a web address: never a script address.
//
// F-051 (design-system.md 2, cause C10; coordinator review of phase 1, item 6): one quiet line, "Help · <support
// contact> · Privacy notice · Version <n>", with the Acknowledgement of Country below it. The word "Placeholder" is
// shown once, as a note, instead of after every value. Each placeholder value still carries its own "Placeholder" mark
// for a screen reader, so every reader is told which values are placeholders (FR-022).
import type { ContentValue, ShellWebSettings } from "../../../shared/config/web-settings";
import "../../../shared/components/primitives.css";
import { PlaceholderLabel } from "./PlaceholderLabel";

/** The one note that stands for every placeholder value in the footer. */
export const PLACEHOLDER_NOTE = "Placeholder text; the client sets these.";

function isWebAddress(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/** A value's "Placeholder" mark, read by a screen reader. On screen the footer's note says it once for all. */
function SpokenPlaceholderMark() {
  return <span className="visually-hidden"> <PlaceholderLabel /></span>;
}

function Value({ content }: { content: ContentValue }) {
  return (
    <>
      {content.value}
      {content.status === "placeholder" && <SpokenPlaceholderMark />}
    </>
  );
}

function Help({ help }: { help: ContentValue }) {
  if (help.status === "client_value" && isWebAddress(help.value)) {
    return (
      <span data-testid="footer-help">
        <a href={help.value} target="_blank" rel="noopener noreferrer">Help</a>
      </span>
    );
  }
  // Placeholder, or not an address: text only, no link.
  return (
    <span data-testid="footer-help">
      Help{help.status === "placeholder" ? <SpokenPlaceholderMark /> : <>: {help.value}</>}
    </span>
  );
}

/** The dot between two parts of the line. A screen reader skips it. */
function Dot() {
  return <span aria-hidden="true">·</span>;
}

interface FooterProps {
  shell: ShellWebSettings;
  buildVersion: string;
  onOpenPrivacyNotice: () => void;
}

export function Footer({ shell, buildVersion, onOpenPrivacyNotice }: FooterProps) {
  const anyPlaceholder = [shell.help, shell.supportContact, shell.acknowledgementOfCountry].some((content) => content.status === "placeholder");
  return (
    <footer className="shell-footer" data-testid="shell-footer">
      <p className="shell-footer-line" data-testid="footer-line">
        <Help help={shell.help} />
        <Dot />
        <span data-testid="footer-support"><Value content={shell.supportContact} /></span>
        <Dot />
        <button type="button" data-testid="footer-privacy" onClick={onOpenPrivacyNotice}>Privacy notice</button>
        <Dot />
        <span data-testid="footer-version">Version {buildVersion}</span>
      </p>
      <p data-testid="footer-acknowledgement"><Value content={shell.acknowledgementOfCountry} /></p>
      {anyPlaceholder && <p className="shell-footer-note" data-testid="footer-placeholder-note">{PLACEHOLDER_NOTE}</p>}
    </footer>
  );
}
