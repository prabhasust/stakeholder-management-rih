// Stand-in for the F-004 hub-user list (sys-001 seed, CON-01). TEST CODE ONLY (D-Q7).
// The addresses are made up by each test, never real ones.
import type { HubUserDirectory } from "../../services/background/src/domain/ports/hub-user-directory";

export interface TestHubUserList extends HubUserDirectory {
  setUnavailable(unavailable: boolean): void;
  /** Every address asked about, in order. */
  readonly calls: string[];
}

export function createTestHubUserList(hubUsers: string[]): TestHubUserList {
  const calls: string[] = [];
  let unavailable = false;
  return {
    calls,
    setUnavailable(value) {
      unavailable = value;
    },
    async isHubUser(recipient) {
      calls.push(recipient);
      if (unavailable) throw new Error("Hub-user list is unavailable");
      return hubUsers.includes(recipient);
    },
  };
}
