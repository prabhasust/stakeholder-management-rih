// The Ask client, loaded when it is first used (F-028; F-010 NFR-PERF-02). The app builds this at sign-in so the shell
// can hold a client, but the real client's code is fetched only when someone opens the pane and asks. It is the same
// client afterwards: this file adds no behaviour, no storage and no other address.
import type { BffClient } from "../../../shared/api/bff-client";
import type { AskClient } from "./ask-client";

export function createLazyAskClient(bff: BffClient & Required<Pick<BffClient, "send">>): AskClient {
  // One load, shared by every call; a failed load is tried again on the next call.
  let loaded: Promise<AskClient> | undefined;
  const real = () => (loaded ??= import("./ask-client.js").then((module) => module.createAskClient(bff), (error) => {
    loaded = undefined;
    throw error;
  }));
  return {
    askQuestion: async (question, signal) => (await real()).askQuestion(question, signal),
    getSuggestedQuestions: async (signal) => (await real()).getSuggestedQuestions(signal),
  };
}
