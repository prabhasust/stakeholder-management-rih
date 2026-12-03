// The footer (F-010 FR-022, NFR-ARC-10, threat T-20): Help, support contact, the privacy notice, the version and the
// Acknowledgement of Country, all from the profile. A value the client has not set shows with the word "Placeholder".
// A Help value becomes a link only when the client has set it and it is a web address: never a script address.
import type { ContentValue, ShellWebSettings } from "../../../shared/config/web-settings";
import { PlaceholderLabel } from "./PlaceholderLabel";

function isWebAddress(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

function Value({ content }: { content: ContentValue }) {
  return (
    <>
      {content.value}
      {content.status === "placeholder" && <> <PlaceholderLabel /></>}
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
  // Placeholder, or not an address: text only, no link. The label says why.
  return (
    <span data-testid="footer-help">
      Help{help.status === "placeholder" ? <> <PlaceholderLabel /></> : <>: {help.value}</>}
    </span>
  );
}

interface FooterProps {
  shell: ShellWebSettings;
  buildVersion: string;
  onOpenPrivacyNotice: () => void;
}

export function Footer({ shell, buildVersion, onOpenPrivacyNotice }: FooterProps) {
  return (
    <footer className="shell-footer" data-testid="shell-footer">
      <Help help={shell.help} />
      <span data-testid="footer-support"><Value content={shell.supportContact} /></span>
      <button type="button" data-testid="footer-privacy" onClick={onOpenPrivacyNotice}>Privacy notice</button>
      <span data-testid="footer-version">Version {buildVersion}</span>
      <p data-testid="footer-acknowledgement"><Value content={shell.acknowledgementOfCountry} /></p>
    </footer>
  );
}
