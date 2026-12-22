// @vitest-environment jsdom
// F-030 T030 (T-UI-07; FR-013, FR-014, FR-033, invariant 2): a user whose role has no create right (the Approver and the user the key
// names for the notice `ai-not-for-role`) sees no Confirm, Edit, Remove, Mark reviewed or Export, and reads MSG-AI-NOT-FOR-ROLE. The
// page shows the reply's flags and decides none itself: with the same reply and the flags turned on, the buttons appear.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PackPage } from "../../../../apps/web/src/features/briefings/PackPage";
import { BRIEFING_MESSAGES } from "../../../../apps/web/src/features/briefings/briefing-messages";
import { fakeClient, recordedReplies } from "../../../support/briefing-web";
import type { BriefingPack } from "../../../../apps/web/src/features/briefings/api/briefing-client";

afterEach(cleanup);

async function shown(pack: BriefingPack) {
  render(<PackPage client={fakeClient(pack).client} subject={{ kind: "person", id: "00000000-0000-4000-8000-000000000001" }} roles={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  await screen.findByTestId("briefing-document");
}

describe("T-UI-07 a reader with no create right", () => {
  it("fr_033 sees the AI notice and none of the five actions", async () => {
    const pack = recordedReplies().forRole;
    expect(pack.offersAiActions, "the recorded reply is one with no create right").toBe(false);
    await shown(pack);
    expect(screen.getByText(BRIEFING_MESSAGES["MSG-AI-NOT-FOR-ROLE"])).toBeTruthy();
    for (const name of [/^Confirm AI statement$/, /^Edit AI statement$/, /^Remove AI statement$/, /^Mark reviewed$/, /^Export$/]) expect(screen.queryByRole("button", { name }), String(name)).toBeNull();
    // Reading, previewing and starting again stay.
    expect(screen.getByRole("button", { name: "Preview" })).toBeTruthy();
  });

  it("nfr_ux_03 the page follows the flags of the reply: the same pack with the flags on shows Mark reviewed and Export", async () => {
    await shown({ ...recordedReplies().forRole, offersAiActions: true, canMarkReviewed: true, canExport: true });
    expect(screen.getByRole("button", { name: "Mark reviewed" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Export" })).toBeTruthy();
  });

  it("fr_033 Mark reviewed is shown but off while the reply says it cannot be marked", async () => {
    await shown({ ...recordedReplies().rich, offersAiActions: true, canMarkReviewed: false });
    expect((screen.getByRole("button", { name: "Mark reviewed" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
