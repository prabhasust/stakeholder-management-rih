// @vitest-environment jsdom
// F-027 T061 (FR-026, NFR-UX-10; data-model section 4.1): each failure of a dashboard or a download has its own words,
// taken from the hub's problem reply.
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { problemFromReply, RecordsProblem } from "../../shared/records/records-client";
import { DashboardError, wordsOf } from "./DashboardError";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const problem = (status: number, type: string, detail = "A sentence from the hub.") =>
  problemFromReply(new Response(JSON.stringify({ type: `urn:srih:problem:${type}`, status, detail }), { status }));

describe("Try again while the reports are busy", () => {
  const button = () => screen.getByRole("button", { name: "Try again" }) as HTMLButtonElement;

  it("fr_026 is held back for the seconds the hub asked, then can be taken", () => {
    vi.useFakeTimers();
    render(<DashboardError problem={new RecordsProblem("throttled", undefined, 30)} onTryAgain={() => undefined} />);
    expect(button().disabled).toBe(true);

    act(() => vi.advanceTimersByTime(29_000));
    expect(button().disabled).toBe(true);

    act(() => vi.advanceTimersByTime(1_000));
    expect(button().disabled).toBe(false);
  });

  it("fr_026 can be taken at once when no wait was given", () => {
    render(<DashboardError problem={new RecordsProblem("throttled")} onTryAgain={() => undefined} />);
    expect(button().disabled).toBe(false);
  });
});

const TOO_LARGE = "The file would be too large. Narrow the filters and try again.";
const TOO_MANY_OF_MINE = "Too many of your records to filter by Me. Clear the owner filter.";

describe("the words of a failure", () => {
  it.each([
    [504, "timeout", "Dashboards took too long to load. Try again.", true],
    [502, "bad_data", "Dashboards could not be shown because the report data was not as expected. Tell the hub administrator.", false],
    [503, "unavailable", "Dashboards are not available right now. The rest of the hub still works.", true],
    [403, "not_allowed", "You do not have access to this.", false],
    [429, "throttled", "Dashboards are busy right now. Try again in a minute.", true],
  ])("fr_026 %i %s", async (status, type, words, canTryAgain) => {
    expect(wordsOf(await problem(status, type))).toEqual({ words, canTryAgain });
  });

  it.each([TOO_LARGE, TOO_MANY_OF_MINE])("fr_026 says what the hub says it can be put right by: %s", async (detail) => {
    expect(wordsOf(await problem(502, "bad_data", detail))).toEqual({ words: detail, canTryAgain: false });
  });
});
