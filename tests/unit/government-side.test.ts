// Unit tests for the government side: FR-019, FR-020, FR-022, T-UNIT-GOV.
import { describe, expect, it } from "vitest";
import { isGovernmentEvent, playAsGovernment } from "../../mocks/scenario-engine/government-side";
import { loadScenarioContext } from "../../mocks/scenario-engine/scenario-validator";
import { ScenarioRefusal, type ScenarioStep } from "../../mocks/scenario-engine/types";

const context = loadScenarioContext();
const references = { "send-letter": "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", invite: "1c9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a22" };

const mail: ScenarioStep = {
  id: "reply-letter", at: "Mon 09:00", event: "mail.send", action: "reply", from: "official.001@gov-sim.example",
  to: ["sim.engager01@evo-sim.example"], item: "PACK-ITEM-010", thread: "send-letter",
};

describe("F-043 government side", () => {
  it("FR-019 a government event plays as an official in gov-sim.example", () => {
    expect(isGovernmentEvent(mail)).toBe(true);
    const facts = playAsGovernment(mail, 1, context, references);
    expect(facts.actor).toMatchObject({ field: "from", personId: "PERSON-001" });
    expect(facts.actor?.address.endsWith("@gov-sim.example")).toBe(true);
  });

  it("FR-019 a reply joins the thread of the referenced step", () => {
    expect(playAsGovernment(mail, 1, context, references).thread).toBe(references["send-letter"]);
  });

  it("FR-019 accept, decline and reschedule name the referenced meeting", () => {
    for (const action of ["accept", "decline"]) {
      const step: ScenarioStep = { at: "Mon 10:00", event: "calendar.invite", action, responder: "official.004@gov-sim.example", meeting: "invite" };
      expect(playAsGovernment(step, 2, context, references).meeting, action).toBe(references.invite);
    }
    const move: ScenarioStep = { at: "Mon 10:00", event: "calendar.invite", action: "reschedule", organiser: "official.001@gov-sim.example", meeting: "invite", new_at: "Fri 17:00 +1w" };
    expect(playAsGovernment(move, 2, context, references).meeting).toBe(references.invite);
  });

  it("FR-020 host_side is recorded for a Teams meeting, hosted by either side", () => {
    const base: ScenarioStep = { at: "Mon 09:00", event: "teams.meeting", organiser: "official.001@gov-sim.example", attendees: ["sim.engager01@evo-sim.example"], item: "PACK-ITEM-003", host_side: "government" };
    expect(playAsGovernment(base, 1, context, {}).hostSide).toBe("government");
    const clientHosted = { ...base, organiser: "sim.engager01@evo-sim.example", attendees: ["official.001@gov-sim.example"], host_side: "client" as const };
    expect(isGovernmentEvent(clientHosted)).toBe(false);
    expect(playAsGovernment(clientHosted, 1, context, {}).hostSide).toBe("client");
  });

  it("FR-020 a directory change is played as the official it concerns", () => {
    const step: ScenarioStep = { at: "Mon 09:00", event: "directory.change", action: "role-change", person: "official.004@gov-sim.example", item: "PACK-ITEM-020" };
    expect(playAsGovernment(step, 1, context, {}).actor).toMatchObject({ field: "person", personId: "PERSON-004" });
  });

  it("FR-022 a government event from a non-government sender is refused as non-government-sender", () => {
    const step = { ...mail, from: "sim.engager01@evo-sim.example" };
    try {
      playAsGovernment(step, 3, context, references);
      throw new Error("expected a refusal");
    } catch (error) {
      expect(error).toBeInstanceOf(ScenarioRefusal);
      expect(error).toMatchObject({ rule: "non-government-sender", stepIndex: 3, field: "from" });
    }
  });

  it("FR-022 an event that is not government-side is not checked for a government sender", () => {
    const pam: ScenarioStep = { at: "Mon 09:00", event: "pam.request", user: "sim.support01@evo-sim.example", reason: "Synthetic reason", minutes: 10 };
    expect(isGovernmentEvent(pam)).toBe(false);
    expect(playAsGovernment(pam, 1, context, {}).actor).toBeUndefined();
  });
});
