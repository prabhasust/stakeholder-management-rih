// Stand-in for the F-006 hub administrator role check. TEST CODE ONLY (D-Q7).

export interface TestRoleCheck {
  isHubAdministrator(userId: string): Promise<boolean>;
  /** Every call made, in order. */
  readonly calls: string[];
}

export function createTestRoleCheck(administratorUserIds: string[]): TestRoleCheck {
  const calls: string[] = [];
  return {
    calls,
    async isHubAdministrator(userId) {
      calls.push(userId);
      return administratorUserIds.includes(userId);
    },
  };
}
