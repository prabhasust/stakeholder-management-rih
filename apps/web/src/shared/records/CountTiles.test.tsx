// @vitest-environment jsdom
// F-050 T022 (FR-057; UI-25; TS-08): count tiles. At most 4; a number and a label; a status tile in its status colour with icon
// and word; counts or day counts only, so a score, grade, rating or probability is refused by the tile's type (NFR-UX-04).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { CountTiles, type CountTile } from "./CountTiles";

afterEach(cleanup);

const tiles: CountTile[] = styleGuideSample.tiles.map((tile) => ({ label: tile.label, number: tile.number, status: tile.status === "overdue" ? "overdue" : undefined }));

describe("CountTiles", () => {
  it("fr_057 shows each tile's number and label", () => {
    render(<CountTiles tiles={tiles} />);
    const shown = screen.getAllByTestId("count-tile");
    expect(shown).toHaveLength(4);
    for (const [index, tile] of tiles.entries()) {
      expect(within(shown[index]).getByText(String(tile.number))).toBeTruthy();
      expect(within(shown[index]).getByText(tile.label)).toBeTruthy();
    }
  });

  it("fr_057 shows at most 4 tiles", () => {
    render(<CountTiles tiles={[...tiles, { label: "Extra", number: 9 }]} />);
    expect(screen.getAllByTestId("count-tile")).toHaveLength(4);
  });

  it("fr_057 puts a status tile in its status colour with an icon and the word, and a plain tile on the neutral surface", () => {
    render(<CountTiles tiles={tiles} />);
    const overdue = screen.getAllByTestId("count-tile").find((tile) => tile.textContent?.includes("Overdue"))!;
    expect(overdue.getAttribute("data-status")).toBe("overdue");
    expect(overdue.querySelector('[data-icon="overdue"]')).not.toBeNull();
    const plain = screen.getAllByTestId("count-tile").find((tile) => tile.textContent?.includes("Issues"))!;
    expect(plain.getAttribute("data-status")).toBeNull();
    expect(plain.querySelector("[data-icon]")).toBeNull();
  });

  it("fr_057 shows a day count with its unit in words", () => {
    render(<CountTiles tiles={[{ label: "Since last contact", number: 12, unit: "days" }]} />);
    expect(screen.getByTestId("count-tile").textContent).toContain("12 days");
  });

  it("fr_057 refuses a score, grade, rating or probability by its type, and shows none", () => {
    render(
      <CountTiles
        tiles={[
          // @ts-expect-error a tile holds a number and a label only; `score` is not a property of a tile
          { label: "Health", number: 3, score: 87 },
          // @ts-expect-error `rating` is not a property of a tile
          { label: "Standing", number: 3, rating: "A" },
          // @ts-expect-error `probability` is not a property of a tile
          { label: "Chance", number: 3, probability: 0.4 },
        ]}
      />,
    );
    expect(document.body.textContent).not.toMatch(/87|\bA\b|0\.4/);
  });
});
