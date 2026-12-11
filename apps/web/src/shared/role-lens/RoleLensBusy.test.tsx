// @vitest-environment jsdom
// F-015 T015 (TS-26; NFR-UX-09): when the hub cannot filter (503, 429 or no answer) the page shows W-10 and "Try again", and the
// chosen role is still chosen. "Try again" asks the same question, and the lens works again when the hub answers.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem, type ProblemKind } from "../records/records-client";
import { ROLE_LENS_KEY } from "../shell/browser-marks";
import { isBusyProblem, type RoleLensChoices, type RoleLensClient } from "./role-lens-client";
import { RoleLens } from "./RoleLens";
import { RoleLensBusy } from "./RoleLensBusy";
import { RoleLensProvider, useRoleLens } from "./role-lens-session";

/** A click, as the person's tap on a control (the repository holds no user-event package, so fireEvent stands in). */
const userEvent = { click: async (element: Element) => { fireEvent.click(element); } };

const REGULATOR = "22222222-2222-4222-8222-222222222222";
const answer: RoleLensChoices = { internalRoles: [], externalRoles: [{ id: REGULATOR, name: "Regulator", retired: false }] };

function Page() {
  const { options, retry, choice } = useRoleLens();
  return (
    <>
      <RoleLens />
      <p data-testid="choice">{choice.externalRole ?? "any"}</p>
      {options.status === "busy" ? <RoleLensBusy onTryAgain={retry} /> : null}
    </>
  );
}

beforeEach(() => { window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR })); });
afterEach(cleanup);

describe("TS-26 the hub is busy", () => {
  it.each<[string, ProblemKind]>([["503", "unavailable"], ["429", "throttled"], ["no answer", "no_answer"]])(
    "nfr_ux_09 on %s the page shows W-10 and Try again, and the chosen role is still chosen", async (_name, kind) => {
      let calls = 0;
      const client: RoleLensClient = {
        getChoices: vi.fn(async () => {
          calls += 1;
          if (calls === 1) throw new RecordsProblem(kind);
          return answer;
        }),
      };
      render(<RoleLensProvider client={client}><Page /></RoleLensProvider>);
      expect((await screen.findByTestId("role-lens-busy")).textContent).toContain("The hub is busy right now, so this list could not be filtered. Your role choice is kept. Try again in a moment.");
      expect(screen.getByTestId("choice").textContent).toBe(REGULATOR);
      expect(window.sessionStorage.getItem(ROLE_LENS_KEY)).toContain(REGULATOR);
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(await screen.findByRole("radio", { name: "Regulator", checked: true })).toBeTruthy();
      expect(screen.queryByTestId("role-lens-busy")).toBeNull();
    },
  );

  it("nfr_ux_09 only a busy failure is shown as busy", () => {
    expect(isBusyProblem(new RecordsProblem("unavailable"))).toBe(true);
    expect(isBusyProblem(new RecordsProblem("throttled"))).toBe(true);
    expect(isBusyProblem(new RecordsProblem("no_answer"))).toBe(true);
    expect(isBusyProblem(new RecordsProblem("not_allowed"))).toBe(false);
    expect(isBusyProblem(new Error("x"))).toBe(false);
  });
});
