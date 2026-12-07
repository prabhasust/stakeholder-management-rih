// @vitest-environment jsdom
// F-050 pr feedback #1, point 2: a record page shows its sensitivity once. The trust strip shows it, so the chip row
// under the header (status, Archived, Unverified) must not show it again. A card in a list keeps its own badge.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CardMarks } from "./RegisterBadges";
import { RecordBadges } from "./RecordFacts";

afterEach(cleanup);

describe("sensitivity on a record page", () => {
  it("is not repeated in the chip row", () => {
    render(<RecordBadges personStatus="active" archived={false} unverified={false} sensitivity="sensitive" />);
    expect(screen.queryByTestId("badge-sensitivity")).toBeNull();
  });

  it("still shows on a list card", () => {
    render(<CardMarks card={{ personStatus: "active", archived: false, unverified: false, sensitivity: "sensitive" } as never} />);
    expect(screen.getByTestId("badge-sensitivity")).toBeTruthy();
  });
});
