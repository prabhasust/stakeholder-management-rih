// @vitest-environment jsdom
// F-023 T049 (FR-020, FR-030): the 5 x 5 matrix grid - 25 cells, counts and bands in words, usable by keyboard.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RiskMatrixGrid, type GridCell } from "./RiskMatrixGrid";

afterEach(cleanup);

const SCALE = [1, 2, 3, 4, 5];
const cells: GridCell[] = SCALE.flatMap((likelihood) => SCALE.map((consequence): GridCell => ({
  likelihood, consequence,
  count: likelihood === 1 && consequence === 1 ? 1 : likelihood === 5 && consequence === 5 ? 3 : 0,
  bandWord: likelihood === 3 ? "No band set" : "High",
  tone: likelihood === 3 ? "card" : "risk",
})));

const nameOf = (likelihood: number, consequence: number) => new RegExp(`^Likelihood ${likelihood}, consequence ${consequence}:`);
const cell = (likelihood: number, consequence: number) => screen.getByRole("button", { name: nameOf(likelihood, consequence) });

describe("T049 the matrix grid", () => {
  it("fr_020 shows 25 cells, consequence 5 on the top row and likelihood across", () => {
    render(<RiskMatrixGrid cells={cells} onChoose={() => undefined} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(25);
    expect(buttons[0]).toBe(cell(1, 5));
    expect(buttons[4]).toBe(cell(5, 5));
    expect(buttons[20]).toBe(cell(1, 1));
  });

  it("fr_020 says each count in words, with the band word or that no band is set", () => {
    render(<RiskMatrixGrid cells={cells} onChoose={() => undefined} />);
    expect(cell(1, 1).textContent).toContain("1 risk");
    expect(cell(5, 5).textContent).toContain("3 risks");
    expect(cell(2, 2).textContent).toContain("No risks");
    expect(cell(2, 2).textContent).toContain("High");
    expect(cell(3, 2).textContent).toContain("No band set");
    expect(cell(3, 2).getAttribute("data-tone")).toBe("card");
  });

  it("fr_020 the arrow keys move between cells and stop at the edges", () => {
    render(<RiskMatrixGrid cells={cells} onChoose={() => undefined} />);
    cell(2, 2).focus();
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    press("ArrowRight");
    expect(document.activeElement).toBe(cell(3, 2));
    press("ArrowUp");
    expect(document.activeElement).toBe(cell(3, 3));
    press("ArrowLeft");
    press("ArrowDown");
    expect(document.activeElement).toBe(cell(2, 2));
    cell(1, 1).focus();
    press("ArrowLeft");
    press("ArrowDown");
    expect(document.activeElement).toBe(cell(1, 1));
  });

  it("fr_020 every cell, empty ones too, can be focused and chosen", () => {
    const onChoose = vi.fn();
    render(<RiskMatrixGrid cells={cells} onChoose={onChoose} />);
    for (const button of screen.getAllByRole("button")) expect((button as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(cell(4, 2));
    expect(onChoose).toHaveBeenCalledWith(4, 2);
  });
});
