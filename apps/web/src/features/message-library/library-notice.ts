// A sentence the library shows once on arrival (F-022 UI-04): after a return that ends the approver's sight of the position, the screen goes
// to the library and says so. Held in memory only; reloading the page forgets it, which is right for a sentence about one moment.
let waiting: string | undefined;

export function leaveLibraryNotice(text: string): void {
  waiting = text;
}

/** The sentence left for the library, once. */
export function takeLibraryNotice(): string | undefined {
  const text = waiting;
  waiting = undefined;
  return text;
}
