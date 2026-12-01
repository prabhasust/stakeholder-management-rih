// Stand-in for the F-008 elevation check (CON-14). TEST CODE ONLY (D-Q7).
import type { ElevationCheck } from "../../services/background/src/domain/ports/elevation-check";
import type { VerifiedCaller } from "../../services/background/src/domain/ports/caller-verifier";

export interface TestElevation extends ElevationCheck {
  /** Approves one elevation reference for one user. */
  approve(elevationRef: string, userId: string): void;
  readonly calls: Array<{ elevationRef: string; userId?: string }>;
}

export function createTestElevation(): TestElevation {
  const approved = new Set<string>();
  const calls: Array<{ elevationRef: string; userId?: string }> = [];
  return {
    calls,
    approve(elevationRef, userId) {
      approved.add(`${elevationRef}|${userId}`);
    },
    async isApproved(elevationRef, caller: VerifiedCaller) {
      calls.push({ elevationRef, userId: caller.userId });
      return caller.userId !== undefined && approved.has(`${elevationRef}|${caller.userId}`);
    },
  };
}
