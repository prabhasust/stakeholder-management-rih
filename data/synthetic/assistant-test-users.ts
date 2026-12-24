// The four hub users the assistant questions are asked as. They have a file of their own so that the answer key
// (`assistant-answer-key.ts`) and the CON-18 question set (`con18-question-set.ts`) can both read them without importing each other.
import { ACCESS_019 } from "./assistant-question-set";

/** The four fixed test users (Clarifications Q3, A-13, DEC-F019-02), by their role in the key. */
export const ASSISTANT_TEST_USERS = {
  networkEngagerSensitive: "0e5a1000-0000-5000-8000-ac15e6d010c5",
  executiveBothScopes: "0e5a1000-0000-5000-8000-1c38d549135e",
  retailEngagerGeneral: ACCESS_019.hiddenFrom,
  hubAdministrator: "0e5a1000-0000-5000-8000-3e7f5db32526",
} as const;
