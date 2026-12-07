// "Edit" in the list's detail panel opens the person's page with the edit form already open. The request is kept in
// memory only, for the one page load that follows: nothing goes in the address or the browser's storage.
let requestedId: string | undefined;

export function requestEditOf(personId: string): void {
  requestedId = personId;
}

export function isEditRequestedFor(personId: string): boolean {
  return requestedId === personId;
}

export function clearEditRequest(): void {
  requestedId = undefined;
}
