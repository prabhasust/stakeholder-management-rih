// The four test users of the assistant answer key and the client ids of the simulated profile, named once for the F-029 tests.
// The users are the hub user ids of `ASSISTANT_TEST_USERS` (data/synthetic/assistant-answer-key.ts), written out here because
// a test must not take its expected values from the code under test, and the client ids are the profile's.

export const TEST_USERS = {
  networkEngagerSensitive: "0e5a1000-0000-5000-8000-ac15e6d010c5",
  executiveBothScopes: "0e5a1000-0000-5000-8000-1c38d549135e",
  retailEngagerGeneral: "0e5a1000-0000-5000-8000-c47f46ebfaf4",
  hubAdministrator: "0e5a1000-0000-5000-8000-3e7f5db32526",
} as const;
export type TestUserKey = keyof typeof TEST_USERS;
export const TEST_USER_KEYS = Object.keys(TEST_USERS) as TestUserKey[];

/** The two approved assistant identities of the simulated profile, the two stand-ins that are not approved, and the web client. */
export const CLIENTS = {
  approvedA: "00000000-0000-4000-8000-0000000000c1",
  approvedB: "00000000-0000-4000-8000-0000000000c2",
  copilotStandIn: "00000000-0000-4000-8000-0000000000c8",
  localAgentStandIn: "00000000-0000-4000-8000-0000000000c9",
  web: "00000000-0000-4000-8000-0000000000a1",
} as const;
