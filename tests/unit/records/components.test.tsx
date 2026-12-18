// @vitest-environment jsdom
// T020 (F-013 FR-014, FR-019, FR-035, FR-037, TS-27): the shared components of FS §9.5, checked through what a person
// sees and what a screen reader is given. Synthetic text only.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiLabel } from "../../../apps/web/src/shared/components/AiLabel";
import { AiUnavailableState } from "../../../apps/web/src/shared/components/AiUnavailableState";
import { Card } from "../../../apps/web/src/shared/components/Card";
import { ErrorState } from "../../../apps/web/src/shared/components/ErrorState";
import { LoadingState } from "../../../apps/web/src/shared/components/LoadingState";
import { MaskedValue } from "../../../apps/web/src/shared/components/MaskedValue";
import { PRIMARY_BUTTON_LIMIT_MESSAGE, PrimaryButton } from "../../../apps/web/src/shared/components/PrimaryButton";
import { RoleChip } from "../../../apps/web/src/shared/components/RoleChip";
import { SecondaryButton } from "../../../apps/web/src/shared/components/SecondaryButton";
import { SensitivityBadge } from "../../../apps/web/src/shared/components/SensitivityBadge";
import { SourceLink } from "../../../apps/web/src/shared/components/SourceLink";
import { StatusChip } from "../../../apps/web/src/shared/components/StatusChip";
import { Tile } from "../../../apps/web/src/shared/components/Tile";
import { TruncatedText } from "../../../apps/web/src/shared/components/TruncatedText";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/");
});

// The pack's markup-looking record title (FR-041): it must show as these characters and create no element.
const MARKUP_TITLE = "<img src=x onerror=alert(1)>";
const SOURCE_RECORD_PATH = "/framework/records/interaction/00000000-0000-4000-8000-000000000001";

describe("PrimaryButton and SecondaryButton (FR-035, Story 7 scenario 1)", () => {
  it("fr_035 shows the primary button's label in sentence case and runs its action", () => {
    const onClick = vi.fn();
    render(<PrimaryButton label="Save changes" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("fr_035 reports a second primary button in the same view during development", () => {
    const reportError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <>
        <PrimaryButton label="Save" onClick={() => {}} />
        <PrimaryButton label="Send" onClick={() => {}} />
      </>,
    );
    expect(reportError).toHaveBeenCalledWith(PRIMARY_BUTTON_LIMIT_MESSAGE);
  });

  it("fr_035 reports nothing for one primary button in a view", () => {
    const reportError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<PrimaryButton label="Save" onClick={() => {}} />);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("fr_035 shows the secondary button outlined, with its label in sentence case as given", () => {
    render(<SecondaryButton label="Clear filters" onClick={() => {}} />);
    const button = screen.getByRole("button", { name: "Clear filters" });
    expect(getComputedStyle(button).borderStyle).toBe("solid");
    expect(getComputedStyle(button).textTransform).toBe("none");
  });
});

describe("chips and badges keep their meaning without colour (FR-035, Story 7 scenario 2)", () => {
  it("fr_035 status chip shows an icon and its word", () => {
    render(<StatusChip tone="risk" word="Overdue" />);
    const chip = screen.getByText("Overdue").parentElement!;
    expect(chip.querySelector("[data-icon='risk']")).not.toBeNull();
  });

  it("fr_035 AI label shows an icon and the word AI", () => {
    render(<AiLabel isConfirmed={false}>Synthetic suggested summary</AiLabel>);
    const tag = screen.getByText("AI").parentElement!;
    expect(tag.querySelector("[data-icon='ai']")).not.toBeNull();
  });

  it("fr_035 sensitivity badge shows a lock icon and the level name Sensitive", () => {
    render(<SensitivityBadge level="sensitive" />);
    const badge = screen.getByText("Sensitive").parentElement!;
    expect(badge.querySelector("[data-icon='lock']")).not.toBeNull();
  });

  it("fr_035 sensitivity badge names the Ministerial – restricted level in words", () => {
    render(<SensitivityBadge level="restricted" />);
    const badge = screen.getByText("Ministerial – restricted").parentElement!;
    expect(badge.querySelector("[data-icon='lock']")).not.toBeNull();
  });
});

describe("AiLabel (FR-035, Story 7 scenario 3)", () => {
  it("fr_035 sits beside a value that a person has not confirmed", () => {
    render(<AiLabel isConfirmed={false}>Synthetic suggested summary</AiLabel>);
    const value = screen.getByText("Synthetic suggested summary");
    expect(value.parentElement!.textContent).toContain("AI");
  });

  it("fr_035 is gone once a person confirms the value", () => {
    render(<AiLabel isConfirmed={true}>Synthetic suggested summary</AiLabel>);
    expect(screen.getByText("Synthetic suggested summary")).toBeTruthy();
    expect(screen.queryByText("AI")).toBeNull();
  });
});

describe("SourceLink (FR-035, Story 7 scenario 4)", () => {
  it("fr_035 has an accessible name that says what it opens", () => {
    render(<SourceLink path={SOURCE_RECORD_PATH} sourceName="Meeting with the Synthetic Planning Office" />);
    expect(screen.getByRole("link", { name: "Open source: Meeting with the Synthetic Planning Office" })).toBeTruthy();
  });

  it("fr_035 goes to the source record's address when selected (the backend still decides on open)", () => {
    render(<SourceLink path={SOURCE_RECORD_PATH} sourceName="Meeting with the Synthetic Planning Office" />);
    fireEvent.click(screen.getByRole("link"));
    expect(window.location.pathname).toBe(SOURCE_RECORD_PATH);
  });
});

describe("Tile, Card and RoleChip (FR-035)", () => {
  it("fr_035 tile is one target holding its icon, short title and one line, and goes to its address", () => {
    render(<Tile icon="C" title="Commitments" line="Three due this week" path="/commitments" />);
    const tile = screen.getByRole("link", { name: "Commitments Three due this week" });
    fireEvent.click(tile);
    expect(window.location.pathname).toBe("/commitments");
  });

  it("fr_035 card shows a title, one sentence, a metadata row and an Open link naming the card", () => {
    render(
      <Card
        title="Synthetic Planning Office"
        sentence="A planning body for the synthetic district."
        metadata={["Organisation", "Updated 27 Nov 2026"]}
        openPath={SOURCE_RECORD_PATH}
      />,
    );
    expect(screen.getByRole("heading", { name: "Synthetic Planning Office" })).toBeTruthy();
    expect(screen.getByText("A planning body for the synthetic district.")).toBeTruthy();
    expect(screen.getByText("Organisation · Updated 27 Nov 2026")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open Synthetic Planning Office" }).textContent).toBe("Open");
  });

  it("fr_035 several role chips may sit on one item, each a role name", () => {
    render(
      <p>
        <RoleChip roleName="Owner" />
        <RoleChip roleName="Attendee" />
        <RoleChip roleName="Briefed" />
      </p>,
    );
    expect(screen.getByText("Owner")).toBeTruthy();
    expect(screen.getByText("Attendee")).toBeTruthy();
    expect(screen.getByText("Briefed")).toBeTruthy();
  });
});

describe("text a person typed is shown as text (FR-037, Story 7 scenario 5)", () => {
  it("fr_037 card title that looks like markup shows its characters and creates no element", () => {
    render(<Card title={MARKUP_TITLE} sentence="Synthetic sentence." metadata={[]} openPath={SOURCE_RECORD_PATH} />);
    expect(screen.getByRole("heading").textContent).toBe(MARKUP_TITLE);
    expect(document.querySelector("img")).toBeNull();
  });

  it("fr_037 tile title that looks like markup shows its characters and creates no element", () => {
    render(<Tile icon="T" title={MARKUP_TITLE} line="Synthetic line" path="/" />);
    expect(screen.getByRole("link").textContent).toContain(MARKUP_TITLE);
    expect(document.querySelector("img")).toBeNull();
  });

  it("fr_037 shortened text that looks like markup shows its characters and creates no element", () => {
    render(<TruncatedText text={MARKUP_TITLE} maxCharacters={10} />);
    expect(screen.getByTestId("truncated-full").textContent).toBe(MARKUP_TITLE);
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("TruncatedText (FR-037)", () => {
  const longName = "Synthetic Regional Infrastructure Coordination and Planning Office";

  it("fr_037 shows a shortened value on screen and gives a screen reader the full value", () => {
    render(<TruncatedText text={longName} maxCharacters={20} />);
    expect(screen.getByTestId("truncated-visible").textContent).toBe("Synthetic Regional I…");
    expect(screen.getByTestId("truncated-full").textContent).toBe(longName);
  });

  it("fr_037 shows the full value when it receives keyboard focus", () => {
    render(<TruncatedText text={longName} maxCharacters={20} />);
    fireEvent.focus(screen.getByTestId("truncated-text"));
    expect(screen.getByTestId("truncated-visible").textContent).toBe(longName);
  });

  it("fr_037 leaves a value that fits as it is", () => {
    render(<TruncatedText text="Short name" maxCharacters={20} />);
    expect(screen.getByTestId("truncated-visible").textContent).toBe("Short name");
  });
});

describe("MaskedValue (FR-019)", () => {
  it("fr_019 shows a lock, the word Hidden and the sentence, never an empty value", () => {
    render(<MaskedValue />);
    const masked = screen.getByTestId("masked-value");
    expect(masked.querySelector("[data-icon='lock']")).not.toBeNull();
    expect(screen.getByText("Hidden")).toBeTruthy();
    expect(screen.getByText("You don't have access to this field.")).toBeTruthy();
  });
});

// NFR-AVL-10 (tell users when AI is unavailable) is proved by the AI-unavailable test below (nfr-verification-plan.md).
describe("states (FR-014, Story 7 scenario 7)", () => {
  it("fr_014 AI unavailable state says so in words and the rest of the page still works", () => {
    const onClick = vi.fn();
    render(
      <>
        <AiUnavailableState />
        <SecondaryButton label="Add a note" onClick={onClick} />
      </>,
    );
    expect(screen.getByText("AI is not available right now. The rest of this page still works.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add a note" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("fr_014 error state says what happened and offers Try again", () => {
    const onTryAgain = vi.fn();
    render(<ErrorState message="Something went wrong getting these records. Try again." onTryAgain={onTryAgain} />);
    expect(screen.getByRole("alert").textContent).toContain("Something went wrong getting these records. Try again.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onTryAgain).toHaveBeenCalledTimes(1);
  });

  it("fr_014 loading state is marked busy and says Loading…", () => {
    render(<LoadingState />);
    const loading = screen.getByRole("status");
    expect(loading.getAttribute("aria-busy")).toBe("true");
    expect(loading.textContent).toContain("Loading…");
  });
});
