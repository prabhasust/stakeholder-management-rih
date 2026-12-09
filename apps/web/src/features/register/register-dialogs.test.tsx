// @vitest-environment jsdom
// F-051 T024 (TS-12; FR-056, FR-043): the five register dialogs are native modal dialogs, so focus stays inside them,
// closed by Cancel or Escape with focus back on what opened them. Their words and writes are F-014's and are checked
// by its own tests.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../../../../../tests/helpers/dialog-stand-in";
import { ArchiveStakeholder } from "./ArchiveStakeholder";
import { ConfirmRecord } from "./ConfirmRecord";
import { DuplicateWarning } from "./DuplicateWarning";
import { MoveOrganisation } from "./MoveOrganisation";
import { OwnerPicker } from "./OwnerPicker";
import type { RegisterClient } from "./register-client";
import { RegisterSessionProvider } from "./register-session";

installDialogStandIn();
afterEach(cleanup);

const never = () => new Promise<never>(() => {});
const client = { listStakeholders: never, getOrganisationTree: never } as unknown as RegisterClient;
const show = (element: ReactElement) => render(
  <RegisterSessionProvider client={client} user={{ id: "u", displayName: "Yumi Example" }}>{element}</RegisterSessionProvider>,
);

const modal = (testId: string) => screen.getByTestId(testId) as HTMLDialogElement;

function expectModalCard(testId: string): void {
  const dialog = modal(testId);
  expect(dialog.tagName).toBe("DIALOG");
  expect(dialog.open).toBe(true);
  expect(dialog.className).toContain("modal-card");
}

const OPENERS: Array<[string, string, ReactElement]> = [
  ["Archive", "archive-confirm", <ArchiveStakeholder kind="person" id="p" version="1" onChanged={() => {}} />],
  ["Confirm record", "confirm-record", <ConfirmRecord kind="person" id="p" version="1" onChanged={() => {}} />],
  ["Move", "move-dialog", <MoveOrganisation id="o" version="1" onChanged={() => {}} />],
];

describe.each(OPENERS)("the %s dialog", (button, testId, element) => {
  const open = () => {
    show(element);
    const opener = screen.getByRole("button", { name: button });
    opener.focus();
    fireEvent.click(opener);
    return opener;
  };

  it("opens as a modal card", () => {
    open();
    expectModalCard(testId);
  });

  it.each([
    ["Cancel", () => fireEvent.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
  ])("closes on %s and gives focus back to its button", (_how, close) => {
    const opener = open();
    close();
    expect(screen.queryByTestId(testId)).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

describe("the owner picker and the duplicate warning", () => {
  it("opens the owner picker as a modal card that Escape closes", () => {
    const onClose = vi.fn();
    show(<OwnerPicker title="Change primary owner" onChoose={never} onClose={onClose} />);
    expectModalCard("owner-picker");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("opens the duplicate warning as a modal card that Escape cancels", () => {
    const onCancel = vi.fn();
    show(<DuplicateWarning matches={[{ id: "p", kind: "person", displayName: "Cecily Faraday", reason: "same-work-email" }]}
      onCancel={onCancel} onOpenExisting={() => {}} onSaveAnyway={() => {}} saving={false} />);
    expectModalCard("duplicate-warning");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalled();
  });
});
