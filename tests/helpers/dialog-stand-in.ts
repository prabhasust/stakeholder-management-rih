// jsdom has no `showModal` or `close` on <dialog>. These stand-ins do what a browser does that the component tests
// can see: set or remove `open`, and send `close`. Pressing Escape in a browser sends `cancel` to an open modal dialog;
// a test sends that event itself with `pressEscapeOn`. The end-to-end tests cover the real browser.
import { act, fireEvent } from "@testing-library/react";

export function installDialogStandIn(): void {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: () => void; close?: () => void };
  proto.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  proto.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

/** What the browser does when Escape is pressed in an open modal dialog: a `cancel` event, then it closes. */
export function pressEscapeOn(dialog: HTMLElement): void {
  const notStopped = fireEvent(dialog, new Event("cancel", { cancelable: true }));
  // The close event updates React state, so it is sent inside act() like any other test event.
  if (notStopped) act(() => (dialog as HTMLDialogElement).close());
}
