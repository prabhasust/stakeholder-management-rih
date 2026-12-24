// T022 (US2; FR-007, FS-ACC-09, NFR-AI-05, NFR-RF-01, BI-16): the reply-class rule and the name check, through the route.
//   T-CLS-02  what the key says is not delivered gets exactly {outcome, requestId, message}; a clean answer is whole
//   T-NAME-01 a question naming a person the user may open: ask_in_hub, nothing sent, none of the question in the reply
//   T-NAME-02 a hidden person and an invented person give the same reply and the same entry (nothing is revealed)
//   T-NAME-03 an answer that names an openable person in its text or a source title: ask_in_hub after the assistant answered
//   T-NAME-04 one question writes one AI query entry and the read entries of the one name read
// The unit tests of `classOfReply` (reply-class.test.ts) run all 18 pack class cases; the assistant mock answers only its
// seeded questions, so through the route the classes are the ones those questions' sources have (the key's `replyDataClass`).
// Pushing each of the 18 cases through the route needs a scripted CON-11 stand-in: recorded in implementation-notes.md.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SIMULATED_CITATION_ORIGINS } from "../../../mocks/assistant/answers";
import { startInterfaceWorld, type InterfaceWorld } from "../../helpers/interface-backend";
import {
  ASK_IN_HUB_TEXT, con18Expected, con18Items, expectedInterfaceReply, nameCheckSeeds, requireCases,
} from "../../helpers/interface-key";
import { actualReply, questionById } from "../../helpers/assistant-key";
import { TEST_USER_KEYS, TEST_USERS, type TestUserKey } from "../../helpers/interface-users";
import { seededUsersWithGroups } from "../../support/seeded-access-settings";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

const ASK_IN_HUB_KEYS = ["message", "outcome", "requestId"];

/** The full names this user may open, read through F-006 as the user (not through the interface). Empty when F-006 refuses the read. */
async function openableNames(user: TestUserKey): Promise<string[]> {
  const seeded = seededUsersWithGroups().find((candidate) => candidate.hubUserId === TEST_USERS[user])!;
  const names: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await hub.world.recordsFor(seeded).list("person", { fields: ["fullName"], pageSize: 100, cursor });
    if (page.status === "failure") {
      if (page.error.category === "not_allowed") return [];
      throw new Error("The test could not read the people the user may open.");
    }
    for (const record of page.value.records) if (typeof record.fullName === "string") names.push(record.fullName);
    cursor = page.value.nextCursor;
  } while (cursor !== undefined);
  return names;
}

/** A name that is not a synthetic placeholder ("Synth ..."): the pack's named people, so a question reads as a question. */
const realisticName = (names: string[]) => names.find((name) => !name.startsWith("Synth ")) ?? names[0];

describe("T-CLS-02 the reply class", () => {
  it("a reply the key does not deliver is exactly {outcome, requestId, message}, and the Ask pane answers the same case as before", async () => {
    let notDelivered = 0;
    let delivered = 0;
    for (const item of con18Items()) {
      for (const user of TEST_USER_KEYS) {
        const label = `${item.questionId} as ${user}`;
        const viaInterface = con18Expected(item.questionId, "T-C18-IT16", user);
        const reply = (await hub.ask(user, item.question)).json();
        const pane = (await hub.askPane(user, item.question)).json();
        // The pane is unchanged: it gives what it gave before F-029, which is the key's pane result.
        expect(pane.outcome, `${label} in the pane`).toBe(viaInterface.outcome);
        if (viaInterface.interfaceOutcome === "ask_in_hub") {
          expect(Object.keys(reply).sort(), label).toEqual(ASK_IN_HUB_KEYS);
          expect(reply.message, label).toBe(ASK_IN_HUB_TEXT);
          notDelivered += 1;
        } else if (viaInterface.outcome === "answered") {
          expect(actualReply(reply), label).toEqual(expectedInterfaceReply(item, "T-C18-IT16", user));
          delivered += 1;
        }
      }
    }
    requireCases(notDelivered, "T-CLS-02 (not delivered)");
    requireCases(delivered, "T-CLS-02 (delivered)");
  }, 600_000);
});

describe("T-NAME-01 a question that names a person the user may open", () => {
  it("is ask_in_hub in lower, upper and mixed case, nothing is sent, and no word of the question is in the reply", async () => {
    let ran = 0;
    for (const user of ["executiveBothScopes", "networkEngagerSensitive"] as const) {
      const name = realisticName(await openableNames(user));
      const mixed = name.split(" ").map((word, at) => (at % 2 === 0 ? word.toUpperCase() : word.toLowerCase())).join(" ");
      for (const written of [name.toLowerCase(), name.toUpperCase(), mixed]) {
        const question = `Please tell me about ${written} and the unusualplantword.`;
        const requestId = randomUUID();
        const reply = await hub.ask(user, question, { requestId });
        expect(reply.status, `${user} ${written}`).toBe(200);
        expect(reply.json().outcome, `${user} ${written}`).toBe("ask_in_hub");
        expect(Object.keys(reply.json()).sort()).toEqual(ASK_IN_HUB_KEYS);
        expect(hub.assistantCallsFor(requestId), "nothing is sent to the assistant mock").toHaveLength(0);
        const text = JSON.stringify(reply.json()).toLowerCase();
        for (const word of [...written.toLowerCase().split(" "), "unusualplantword", "please"]) expect(text, `reply holds "${word}"`).not.toContain(word);
        ran += 1;
      }
    }
    requireCases(ran, "T-NAME-01");
  });
});

describe("T-NAME-02 a hidden person and an invented person look the same to U1", () => {
  it("gives identical bodies apart from the request id, identical entries, and the same reads of the person table", async () => {
    const seeds = nameCheckSeeds();
    expect(await openableNames("networkEngagerSensitive"), "the hidden person is hidden from U1").not.toContain(seeds.hiddenPerson.fullName);
    const askAndObserve = async (question: string) => {
      const requestId = randomUUID();
      const reply = await hub.ask("networkEngagerSensitive", question, { requestId });
      const entries = hub.aiQueryRows().filter((row) => row.srih_requestid === requestId);
      const recordsCalls = hub.recordsRequestLog().filter((entry) => entry.requestIdentifier === requestId);
      return { reply, entries, recordsCalls };
    };
    const hidden = await askAndObserve(seeds.questions.hiddenPerson);
    const invented = await askAndObserve(seeds.questions.invented);
    expect({ ...hidden.reply.json(), requestId: "x" }).toEqual({ ...invented.reply.json(), requestId: "x" });
    expect(hidden.reply.json().outcome).toBe("no_sources_found");
    expect(hidden.entries).toHaveLength(1);
    expect(invented.entries).toHaveLength(1);
    expect(hidden.entries[0].srih_detail).toBe(invented.entries[0].srih_detail);
    expect(hidden.entries[0].srih_outcome).toBe(invented.entries[0].srih_outcome);
    // The records mock saw the same calls for both questions: only the one name read (and the log writes), nothing about the hidden person.
    expect(hidden.recordsCalls.map((entry) => entry.outcome)).toEqual(invented.recordsCalls.map((entry) => entry.outcome));
    expect(hidden.recordsCalls.length).toBeGreaterThan(0);
  });
});

describe("T-NAME-03 an answer that names an openable person", () => {
  /** An answered item, a user it is answered for, and the cited record's address, to plant an answer that cites exactly that. */
  function plantedCase() {
    for (const item of con18Items().filter((candidate) => candidate.con18Kind === "answered")) {
      for (const user of TEST_USER_KEYS) {
        if (con18Expected(item.questionId, "T-C18-IT119", user).outcome !== "answered") continue;
        const source = questionById(item.assistantQuestionId).answerParts.flatMap((part) => part.sources).find((candidate) => candidate.backend === "SYS-006");
        if (source?.table && source.recordId) return { user, url: `${SIMULATED_CITATION_ORIGINS.hubOrigin}/records/${source.table}/${source.recordId}` };
      }
    }
    throw new Error("The key has no answered item with a record source.");
  }

  it("with an openable person's name in the answer text is ask_in_hub after the assistant answered; without the name it is answered", async () => {
    const { user, url } = plantedCase();
    const name = realisticName(await openableNames(user));
    const ask = async (text: string) => {
      const question = `Synthetic planted question ${randomUUID()}?`;
      hub.assistant.mock.plantAnswer(hub.assistant.runId, { question, text, citationUrls: [url] });
      const requestId = randomUUID();
      const reply = await hub.ask(user, question, { requestId });
      return { body: reply.json(), calls: hub.assistantCallsFor(requestId).length };
    };
    const plain = await ask("Synthetic planted answer with no person in it.");
    expect(plain.body.outcome, "the control: the same source without a name is delivered").toBe("answered");
    const named = await ask(`Synthetic planted answer that mentions ${name}.`);
    expect(named.calls, "the assistant was asked: the reply, not the question, decided").toBe(2);
    expect(named.body).toEqual({ outcome: "ask_in_hub", requestId: named.body.requestId, message: ASK_IN_HUB_TEXT });
    expect(JSON.stringify(named.body)).not.toContain(name);
  });

  it("an ask-in-hub-name item is ask_in_hub for each user the key says so, and holds nothing else", async () => {
    let ran = 0;
    for (const item of con18Items().filter((candidate) => candidate.con18Kind === "ask-in-hub-name")) {
      for (const user of TEST_USER_KEYS) {
        if (con18Expected(item.questionId, "T-C18-IT119", user).outcome !== "ask_in_hub") continue;
        const reply = (await hub.ask(user, item.question)).json();
        expect(Object.keys(reply).sort(), `${item.questionId} as ${user}`).toEqual(ASK_IN_HUB_KEYS);
        ran += 1;
      }
    }
    requireCases(ran, "T-NAME-03");
  });
});

describe("T-NAME-04 the entries one question writes", () => {
  it("is one ai-query entry, and the read entries of the name read are for table person and the asking user", async () => {
    const observed: string[] = [];
    let ran = 0;
    for (const user of TEST_USER_KEYS) {
      const requestId = randomUUID();
      const started = Date.now();
      const reply = await hub.ask(user, nameCheckSeeds().questions.invented, { requestId });
      const elapsed = Date.now() - started;
      expect(reply.status).toBe(200);
      const written = hub.accessLogRows().filter((row) => row.srih_requestid === requestId);
      const aiQuery = written.filter((row) => row.srih_action === "ai-query");
      const reads = written.filter((row) => row.srih_action !== "ai-query");
      expect(aiQuery, `${user}: one AI query entry`).toHaveLength(1);
      // The people the user may open are read one page at a time, and F-006 writes one read entry for each page that returned a row.
      // The records mock logs outcome and field names only, so the calls of this request are the bound: no more read entries than calls.
      const pages = hub.recordsRequestLog().filter((entry) => entry.requestIdentifier === requestId).length;
      for (const row of reads) {
        // The store calls the person table `contact`.
        expect(row.srih_recordtable, `${user}: a read entry is of the person table`).toBe("contact");
        expect(row.srih_actinguser, `${user}: and of the asking user`).toBe(TEST_USERS[user]);
      }
      expect(reads.length, `${user}: one read entry per page read that gave a row`).toBeLessThanOrEqual(pages);
      observed.push(`${user}: read entries ${reads.length}, pages read ${pages}, ${elapsed} ms for the whole question (early-warning data only)`);
      ran += 1;
    }
    requireCases(ran, "T-NAME-04");
    // For implementation-notes.md and S/cost-model.md (T035): the read entries per question observed in simulated mode.
    console.info(`T-NAME-04 observed:\n${observed.join("\n")}`);
  });
});
