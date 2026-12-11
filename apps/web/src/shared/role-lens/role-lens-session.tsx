// The role lens choice for the signed-in session (F-015 FR-007, ADR-F015-02; contracts/role-lens-ui.md section 2).
// One choice serves every surface, so moving between pages keeps it. It is held in the browser as a session mark
// (`srih.roleLens`, ids only), so a reload in the same tab keeps it and signing out clears it. It is never in the address.
// The roles on offer come from the backend with the chosen ids, so a chosen role that has since been retired stays chosen
// and is shown with "Retired"; only an id the backend says is no role at all (400 `not_on_list`) is dropped.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { readRoleLensMark, writeRoleLensMark } from "../shell/browser-marks";
import { RecordsProblem } from "../records/records-client";
import type { RoleLensChoice, RoleLensClient, RoleOption } from "./role-lens-client";

export type RoleOptionsState =
  | { status: "loading" }
  | { status: "ready"; internalRoles: RoleOption[]; externalRoles: RoleOption[] }
  /** 503, 429 or no answer: the choice is kept and the screen says so (W-10). */
  | { status: "busy" };

export interface RoleLensSession {
  choice: RoleLensChoice;
  options: RoleOptionsState;
  /** Chooses one group's role; `null` is "Any" for that group. */
  choose(group: "internalRole" | "externalRole", roleId: string | null): void;
  /** "All contexts": both groups to "Any" in one action. */
  clear(): void;
  /** Asks for the roles again, after a failure. */
  retry(): void;
}

const RoleLensContext = createContext<RoleLensSession | undefined>(undefined);

export function RoleLensProvider({ client, children }: { client: RoleLensClient; children: ReactNode }) {
  const [choice, setChoice] = useState<RoleLensChoice>(() => readRoleLensMark());
  const [options, setOptions] = useState<RoleOptionsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const change = useCallback((next: RoleLensChoice) => {
    writeRoleLensMark(next);
    setChoice(next);
  }, []);

  useEffect(() => {
    let current = true;
    // The pills already shown stay while the roles are asked for again after a choice, so the controls and the focus do not jump.
    setOptions((shown) => (shown.status === "ready" ? shown : { status: "loading" }));
    client.getChoices(choice).then(
      (roles) => { if (current) setOptions({ status: "ready", ...roles }); },
      (error: unknown) => {
        if (!current) return;
        // An id that is no role at all (400 naming the group) is dropped from the choice; the roles are then asked for again.
        if (error instanceof RecordsProblem && error.kind === "bad_request" && (error.field === "internalRole" || error.field === "externalRole")) {
          change({ ...choice, [error.field]: null });
          return;
        }
        setOptions({ status: "busy" });
      },
    );
    return () => { current = false; };
  }, [client, choice, attempt, change]);

  const session = useMemo<RoleLensSession>(() => ({
    choice,
    options,
    choose: (group, roleId) => change({ ...choice, [group]: roleId }),
    clear: () => change({ internalRole: null, externalRole: null }),
    retry: () => setAttempt((count) => count + 1),
  }), [choice, options, change]);

  return <RoleLensContext.Provider value={session}>{children}</RoleLensContext.Provider>;
}

const LensShownAboveContext = createContext(false);

/**
 * A page that shows the lens itself (the person and organisation pages) wraps its content in this, so a block inside it that
 * would show the lens too (the Interactions tab's timeline) leaves its own out: one lens on a page, one live summary.
 */
export function LensShownAbove({ children }: { children: ReactNode }) {
  return <LensShownAboveContext.Provider value>{children}</LensShownAboveContext.Provider>;
}

/** True inside `LensShownAbove`. */
export const useLensShownAbove = (): boolean => useContext(LensShownAboveContext);

/** The session's role lens, or undefined outside one (a page used on its own in a test shows no lens). */
export function useOptionalRoleLens(): RoleLensSession | undefined {
  return useContext(RoleLensContext);
}

/** The session's role lens. A surface used outside the provider is a programming error. */
export function useRoleLens(): RoleLensSession {
  const session = useContext(RoleLensContext);
  if (session === undefined) throw new Error("The role lens needs the signed-in session's provider.");
  return session;
}
