// Moving between pages with the History API (F-010 FR-001, FR-013). No router package: the shell has one page
// area and a fixed list of addresses. Nothing here calls the backend: a page move is a decision in the browser.

/** The address path now showing, without the query or fragment. */
export function currentPath(): string {
  return window.location.pathname;
}

/** Shows another page and adds it to the browser history, so Back returns to the page before. */
export function navigate(path: string): void {
  window.history.pushState({}, "", path);
  // pushState sends no event of its own; this one tells every listener that the path changed.
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** Calls `listener` whenever the path changes, by `navigate` or by Back and Forward. Returns the way to stop. */
export function subscribeToPath(listener: () => void): () => void {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}
