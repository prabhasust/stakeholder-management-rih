// The two signals between capture's screens and the part of it that is always there (CaptureSession), which sit in
// different places of the page: "the inbox changed, read the count again" and "the user asked how to save an email".

const CHANGED = "srih:capture-changed";
const SAVE_AN_EMAIL = "srih:capture-save-an-email";

function listen(name: string, listener: () => void): () => void {
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
}

export const announceInboxChanged = (): void => { window.dispatchEvent(new Event(CHANGED)); };
export const onInboxChanged = (listener: () => void) => listen(CHANGED, listener);

export const askHowToSaveAnEmail = (): void => { window.dispatchEvent(new Event(SAVE_AN_EMAIL)); };
export const onAskHowToSaveAnEmail = (listener: () => void) => listen(SAVE_AN_EMAIL, listener);
