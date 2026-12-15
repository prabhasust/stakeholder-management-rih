// @vitest-environment jsdom
// F-034 T027 (T-ASET-01, -06, -07, -08, -09, -10 screen parts; FR-009 to FR-013, FR-018, FR-030; contracts/admin-area-ui.md
// section 3): the Settings section with a fake admin client. The cards come from the definitions the client returns, so a
// definition no admin code knows is shown and saved with no change here (T-ASET-08). Written before the screen (T029).
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../helpers/dialog-stand-in";
import { AdminSessionProvider } from "../../apps/web/src/features/admin/api/admin-session";
import type { AdminClient, AdminSettingView } from "../../apps/web/src/features/admin/api/admin-client";
import { SettingsSection } from "../../apps/web/src/features/admin/settings/SettingsSection";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";

installDialogStandIn();
afterEach(cleanup);

type Entry = AdminSettingView;
const base = { description: "What it does.", unit: "", limits: {}, change: "here", state: "readable", ownedBy: "F-034", version: "1" } as const;
const setting = (key: string, extra: Record<string, unknown>): Entry => ({ ...base, key, name: key, fsDefault: 1, kind: "days", ...extra } as unknown as Entry);

const staleDays = setting("stale.days", { name: "Stale relationship threshold", kind: "days", unit: "days", limits: { min: 1, max: 365 }, fsDefault: 60, value: 60 });
const reminders = setting("commitment.reminders", { name: "Commitment reminders", kind: "list", unit: "days before the due date", limits: { minItems: 1, maxItems: 5, itemKind: "days", itemMin: 0, itemMax: 90 }, fsDefault: [7, 1, 0], value: [7, 1, 0] });
const due = setting("notification.default.commitmentDue", { name: "Commitment due soon or overdue", kind: "channel", limits: { allowed: ["teams", "email", "teams-and-email", "weekly-digest", "daily-teams-summary", "none"] }, fsDefault: "teams-and-email", value: "teams-and-email", userMayMute: true });
const risk = setting("notification.default.riskEscalated", { name: "Risk escalated", kind: "channel", limits: { allowed: ["teams", "email", "teams-and-email", "weekly-digest", "daily-teams-summary", "none"], refused: ["none"] }, fsDefault: "teams-and-email", value: "teams-and-email", userMayMute: false });
const digest = setting("notification.digest.dayAndTime", { name: "Weekly digest day and time", kind: "day-and-time", unit: "Canberra time", fsDefault: { day: "monday", time: "07:00" }, value: { day: "monday", time: "07:00" } });
const question = setting("measure.target.sixWeekQuestion", { name: "Target: six-week question", kind: "fixed-text", limits: { maxLength: 500 }, fsDefault: "Answered", value: "Answered" });
const useTarget = setting("measure.target.use", { name: "Target: pilot users active each week", kind: "percentage", unit: "%", limits: { min: 100, max: 100 }, fsDefault: 100, value: 100 });
const suggested = setting("assistant.suggestedQuestions", { name: "Suggested questions in Ask", kind: "list", limits: { minItems: 1, maxItems: 5, itemKind: "text", itemMin: 1, itemMax: 300 }, fsDefault: ["One?"], value: ["One?", "Two?"] });
const ai = setting("ai.enabled", { name: "AI features on", kind: "on-off", change: "read-only", readOnlyReason: "Changed only through the AI controls (F-019)", fsDefault: true, value: true });
const levels = setting("sensitivity.levels", { name: "Sensitivity levels", kind: "fixed-text", change: "read-only", readOnlyReason: "Changed only with the access settings", limits: { maxLength: 500 }, fsDefault: "General", value: "General" });
const unreadable = setting("measure.target.briefingTime", { name: "Target: briefing time", kind: "minutes", unit: "minutes", limits: { min: 1, max: 60 }, state: "cannot-be-read" });
const testSwitch = setting("test.kind.onOff", { name: "Test switch", kind: "on-off", fsDefault: true, value: false });
const everything: Array<Entry | { key: string; state: "cannot-be-read" }> = [staleDays, reminders, due, risk, digest, question, useTarget, suggested, ai, levels, unreadable, { key: "zz.unknown", state: "cannot-be-read" }];

function fakeClient(settings: typeof everything = everything) {
  const client = {
    readAdminSettings: vi.fn(async () => settings.map((entry) => ({ ...entry }))),
    changeAdminSetting: vi.fn(async (key: string, value: unknown, _version: string, _idempotencyKey: string) => ({ ...(settings.find((entry) => entry.key === key) as Entry), value, version: "2" })),
  };
  return client as typeof client & AdminClient;
}
const show = (client: AdminClient) => render(<AdminSessionProvider client={client}><SettingsSection /></AdminSessionProvider>);
const card = async (key: string) => within(await screen.findByTestId(`admin-setting-${key}`));
const openEditor = async (key: string) => { const inCard = await card(key); fireEvent.click(inCard.getByRole("button", { name: "Change" })); return inCard; };

describe("the cards", () => {
  it("us3_s1 shows the five groups, and for each setting its name, value with unit, what it does and what it started from", async () => {
    show(fakeClient());
    const stale = await card("stale.days");
    expect(stale.getByText("Stale relationship threshold")).toBeTruthy();
    expect(stale.getByText("60 days")).toBeTruthy();
    expect(stale.getByText(/What it does/)).toBeTruthy();
    expect(stale.getByText(/Started from/).textContent).toContain("60");
    const headings = screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["Review and data quality", "Notification defaults", "Success-measure targets", "Lists and AI", "Read only"]);
  });

  it("us3_s6 a notification default says whether users can mute it", async () => {
    show(fakeClient());
    expect((await card("notification.default.commitmentDue")).getByText("Users can mute this: Yes")).toBeTruthy();
    expect((await card("notification.default.riskEscalated")).getByText("Users can mute this: No")).toBeTruthy();
  });

  it("t_aset_09 a setting that cannot be read has the words, no value and no editor; an unknown key too", async () => {
    show(fakeClient());
    const briefing = await card("measure.target.briefingTime");
    expect(briefing.getByText("This setting cannot be read. It has been reported for support.")).toBeTruthy();
    expect(briefing.queryByRole("button", { name: "Change" })).toBeNull();
    const unknown = await card("zz.unknown");
    expect(unknown.getByText("This setting cannot be read. It has been reported for support.")).toBeTruthy();
    expect(unknown.queryByRole("button")).toBeNull();
  });
});

describe("read-only settings", () => {
  it("t_aset_10 the AI switch has its words and no control of any kind, and the section never calls the switch route", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    show(fakeClient());
    const aiCard = await card("ai.enabled");
    expect(aiCard.getByText("On")).toBeTruthy();
    expect(aiCard.getByText("Changed only through the AI controls (F-019)")).toBeTruthy();
    expect(aiCard.getByText("There is no screen for it yet.")).toBeTruthy();
    expect(aiCard.queryAllByRole("button")).toHaveLength(0);
    expect(aiCard.queryAllByRole("switch")).toHaveLength(0);
    expect(aiCard.queryAllByRole("checkbox")).toHaveLength(0);
    expect(fetchSpy.mock.calls.map((call) => String(call[0])).filter((url) => url.includes("/ai/switch"))).toHaveLength(0);
    fetchSpy.mockRestore();
  });

  it("us3_s7 sensitivity levels show their reason and offer no change", async () => {
    show(fakeClient());
    const levelsCard = await card("sensitivity.levels");
    expect(levelsCard.getByText("Changed only with the access settings")).toBeTruthy();
    expect(levelsCard.queryByRole("button", { name: "Change" })).toBeNull();
  });
});

describe("one editor for each kind", () => {
  it("fr_010 a number kind is a whole number input with its limits", async () => {
    show(fakeClient());
    const inCard = await openEditor("stale.days");
    const input = inCard.getByRole("spinbutton") as HTMLInputElement;
    expect([input.min, input.max, input.value]).toEqual(["1", "365", "60"]);
  });

  it("fr_011 a channel is a radio group of the allowed words, and Risk escalated has no None", async () => {
    show(fakeClient());
    const normal = await openEditor("notification.default.commitmentDue");
    expect(normal.getAllByRole("radio").map((radio) => (radio as HTMLInputElement).labels?.[0]?.textContent))
      .toEqual(["Teams", "Email", "Teams and email", "Weekly digest", "Daily Teams summary", "None"]);
    const riskCard = await openEditor("notification.default.riskEscalated");
    expect(riskCard.queryByLabelText("None")).toBeNull();
    expect(riskCard.getAllByRole("radio")).toHaveLength(5);
  });

  it("fr_011 day and time is a day select and a time input in Canberra time", async () => {
    show(fakeClient());
    const inCard = await openEditor("notification.digest.dayAndTime");
    expect((inCard.getByLabelText("Day") as HTMLSelectElement).value).toBe("monday");
    expect((inCard.getByLabelText(/Time/) as HTMLInputElement).value).toBe("07:00");
    expect(inCard.getAllByText(/Canberra time/).length).toBeGreaterThan(0);
  });

  it("fr_010 a list of days is up to five number inputs, and a list of text up to five text areas of 300 characters", async () => {
    show(fakeClient());
    const days = await openEditor("commitment.reminders");
    expect(days.getAllByRole("spinbutton").map((input) => (input as HTMLInputElement).value)).toEqual(["7", "1", "0"]);
    const texts = await openEditor("assistant.suggestedQuestions");
    const areas = texts.getAllByRole("textbox") as HTMLTextAreaElement[];
    expect(areas.map((area) => area.value)).toEqual(["One?", "Two?"]);
    expect(areas.every((area) => area.maxLength === 300)).toBe(true);
  });

  it("fr_010 fixed text is one text area that is replaced whole", async () => {
    show(fakeClient());
    const inCard = await openEditor("measure.target.sixWeekQuestion");
    expect((inCard.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Answered");
  });

  it("fr_024 the Use target says it stays at 100", async () => {
    show(fakeClient());
    expect((await card("measure.target.use")).getByText("The target stays at 100% unless the product owner decides otherwise.")).toBeTruthy();
  });
});

describe("t_aset_08 a definition no admin code knows", () => {
  it("fr_012 is shown, edited and saved by the same section", async () => {
    const client = fakeClient([testSwitch]);
    show(client);
    const inCard = await openEditor("test.kind.onOff");
    fireEvent.click(inCard.getByRole("switch"));
    fireEvent.click(inCard.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(client.changeAdminSetting).toHaveBeenCalledWith("test.kind.onOff", true, "1", expect.any(String)));
  });
});

describe("saving", () => {
  it("us3_s2 sends the value, the version read and one key, then shows the new value and Saved", async () => {
    const client = fakeClient();
    show(client);
    const inCard = await openEditor("stale.days");
    fireEvent.change(inCard.getByRole("spinbutton"), { target: { value: "90" } });
    fireEvent.click(inCard.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(client.changeAdminSetting).toHaveBeenCalledWith("stale.days", 90, "1", expect.any(String)));
    expect(await within(screen.getByTestId("admin-setting-stale.days")).findByText("90 days")).toBeTruthy();
    expect((await screen.findAllByText(/^Saved/)).length).toBeGreaterThan(0);
  });

  it("fr_010 a value outside the limits is told in words and nothing is sent", async () => {
    const client = fakeClient();
    show(client);
    const inCard = await openEditor("stale.days");
    fireEvent.change(inCard.getByRole("spinbutton"), { target: { value: "0" } });
    fireEvent.click(inCard.getByRole("button", { name: "Save" }));
    expect(await inCard.findByText("Enter a whole number of days from 1 to 365.")).toBeTruthy();
    expect(client.changeAdminSetting).not.toHaveBeenCalled();
  });

  it("fr_010 a server refusal naming value shows the same words and keeps what was typed", async () => {
    const client = fakeClient();
    client.changeAdminSetting.mockRejectedValueOnce(new RecordsProblem("bad_request", "value"));
    show(client);
    const inCard = await openEditor("stale.days");
    fireEvent.change(inCard.getByRole("spinbutton"), { target: { value: "90" } });
    fireEvent.click(inCard.getByRole("button", { name: "Save" }));
    expect(await inCard.findByText("Enter a whole number of days from 1 to 365.")).toBeTruthy();
    expect((inCard.getByRole("spinbutton") as HTMLInputElement).value).toBe("90");
  });

  it("us4_s7 a stale version says someone changed it first and offers Reload", async () => {
    const client = fakeClient();
    client.changeAdminSetting.mockRejectedValueOnce(new RecordsProblem("conflict"));
    show(client);
    const inCard = await openEditor("stale.days");
    fireEvent.click(inCard.getByRole("button", { name: "Save" }));
    fireEvent.click(await screen.findByRole("button", { name: "Reload" }));
    await waitFor(() => expect(client.readAdminSettings).toHaveBeenCalledTimes(2));
  });

  it("us4_s6 a change the hub could not log is told as not saved", async () => {
    const client = fakeClient();
    client.changeAdminSetting.mockRejectedValueOnce(new RecordsProblem("log_unavailable"));
    show(client);
    const inCard = await openEditor("stale.days");
    fireEvent.click(inCard.getByRole("button", { name: "Save" }));
    expect((await inCard.findByRole("alert")).textContent).toContain("Your change was not saved.");
  });
});

describe("the read", () => {
  it("says the settings cannot be read, with Try again, when the read fails", async () => {
    const client = fakeClient();
    client.readAdminSettings.mockRejectedValueOnce(new RecordsProblem("unavailable"));
    show(client);
    expect((await screen.findByRole("alert")).textContent).toContain("Something went wrong getting these records");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await card("stale.days")).toBeTruthy();
  });
});
