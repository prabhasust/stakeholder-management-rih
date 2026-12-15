// F-024 T084 (FR-016, NFR-INT-06, NFR-SEC-A11; DEC-F024-08): the address "Edit in Microsoft 365" opens. It is a plain
// navigation to the file's own address in its folder: the hub makes no copy, sets no lock and needs no check-out, and
// the user signs in to SharePoint themselves. The web app uses the address as the link's `href`, unchanged.
// The address is given only when every condition holds, and is otherwise null, with no fallback:
// - the user may update the document (F-006 `edit`) and the document is not removed;
// - its file type is one the settings mark `editInMicrosoft365` (only docx, xlsx and pptx can be);
// - the stored address is https, its host is the configured tenant's SharePoint host, and it meets the contract's pattern.
// Simulated mode configures no tenant host, so there no document has an edit address (coordinator decision of 10 Dec).

/** The contract's `editAddress` pattern (DocumentPageView): https, on a SharePoint host, no space, quote or angle bracket. */
const CONTRACT_PATTERN = /^https:\/\/[A-Za-z0-9.-]+\.sharepoint\.com\/[^\s"<>]*$/;
/** The contract's longest address. */
const MOST_CHARACTERS = 2100;

export interface EditAddressFacts {
  /** The file's address as the record store holds it (`url`). */
  storedAddress: string;
  /** The settings mark the file's type `editInMicrosoft365`. */
  editableFileType: boolean;
  /** F-006 allows the user to edit the document. */
  mayEdit: boolean;
  removed: boolean;
}

/**
 * @param tenantHost the client tenant's SharePoint host, a setting; undefined when none is configured (simulated mode)
 * @returns the stored address unchanged, or null
 */
export function editAddressOf(facts: EditAddressFacts, tenantHost: string | undefined): string | null {
  if (!facts.mayEdit || facts.removed || !facts.editableFileType || tenantHost === undefined) return null;
  const address = facts.storedAddress;
  if (address.length > MOST_CHARACTERS || !CONTRACT_PATTERN.test(address)) return null;
  // The pattern has already required https and a SharePoint host; this makes sure it is the client's own tenant.
  return new URL(address).hostname.toLowerCase() === tenantHost.toLowerCase() ? address : null;
}
