// @vitest-environment jsdom
// T063 (F-010 FR-010, FR-011, FR-021, FR-031, SIM-PRN-08, BI-21, threat T-10): the status strip and its marker.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatusStrip } from "../../../../apps/web/src/features/shell/components/StatusStrip";

afterEach(cleanup);

describe("StatusStrip: the marker is shown unless both sides say live", () => {
  it.each([
    ["simulated", "simulated"],
    ["sandbox", "sandbox"],
    [null, "simulated"],
    ["Live", "live"],
  ])("shows the mode as text and SIMULATED DATA with a named icon when the web mode is %s", (webMode, backendMode) => {
    render(<StatusStrip webMode={webMode} backendMode={backendMode} />);
    const strip = screen.getByTestId("status-strip");
    expect(strip.getAttribute("role")).toBe("status");
    expect(strip.getAttribute("aria-label")).toBe("Environment");
    expect(screen.getByTestId("simulated-data-marker").textContent).toContain("SIMULATED DATA");
    expect(screen.getByRole("img", { name: "Simulated" })).toBeTruthy();
    expect(screen.getByTestId("status-mode").textContent).toMatch(/^Mode: /);
  });

  it("hides the marker only when the web app and the backend both say live", () => {
    render(<StatusStrip webMode="live" backendMode="live" />);
    expect(screen.queryByTestId("simulated-data-marker")).toBeNull();
    expect(screen.getByTestId("status-mode").textContent).toBe("Mode: live");
  });

  it("shows the marker when the web app says live and the backend says sandbox", () => {
    render(<StatusStrip webMode="live" backendMode="sandbox" />);
    expect(screen.getByTestId("simulated-data-marker")).toBeTruthy();
  });

  it("shows the marker before sign-in (no backend answer) unless the web app says live", () => {
    render(<StatusStrip webMode="simulated" backendMode={undefined} />);
    expect(screen.getByTestId("simulated-data-marker")).toBeTruthy();
  });

  it("names a mode it does not know as 'unknown' and never prints the raw value", () => {
    render(<StatusStrip webMode={"<b>x</b>"} backendMode="simulated" />);
    expect(screen.getByTestId("status-mode").textContent).toBe("Mode: unknown");
    expect(document.querySelector("b")).toBeNull();
  });

  it("names the mode 'unknown' when the web app and the backend disagree, and keeps the marker", () => {
    render(<StatusStrip webMode="live" backendMode="sandbox" />);
    expect(screen.getByTestId("status-mode").textContent).toBe("Mode: unknown");
    expect(screen.getByTestId("simulated-data-marker")).toBeTruthy();
  });

  it("names the web app's mode before sign-in, when the backend has not answered", () => {
    render(<StatusStrip webMode="sandbox" backendMode={undefined} />);
    expect(screen.getByTestId("status-mode").textContent).toBe("Mode: sandbox");
  });

  it("has no control, and no prop that hides the marker", () => {
    render(<StatusStrip webMode="simulated" backendMode="simulated" />);
    expect(screen.getByTestId("status-strip").querySelector("button, a, input, [tabindex]")).toBeNull();
    // The component's props are the two modes and the connector place: nothing else can hide the marker.
    expect(StatusStrip.length).toBe(1);
  });
});

describe("StatusStrip: the reserved connector status place (FR-031, BI-21)", () => {
  it("is empty, hidden from screen readers and of fixed width", () => {
    render(<StatusStrip webMode="simulated" backendMode="simulated" />);
    const place = screen.getByTestId("connector-status-place");
    expect(place.textContent).toBe("");
    expect(place.getAttribute("aria-hidden")).toBe("true");
    expect(place.style.width).not.toBe("");
  });

  it("keeps its width and leaves the other items as they were when a later feature fills it", () => {
    const { unmount } = render(<StatusStrip webMode="simulated" backendMode="simulated" />);
    const emptyWidth = screen.getByTestId("connector-status-place").style.width;
    const emptyOthers = screen.getByTestId("status-mode").outerHTML + screen.getByTestId("simulated-data-marker").outerHTML;
    unmount();
    render(<StatusStrip webMode="simulated" backendMode="simulated" connectorStatus="2 connectors healthy" />);
    expect(screen.getByTestId("connector-status-place").style.width).toBe(emptyWidth);
    expect(screen.getByTestId("status-mode").outerHTML + screen.getByTestId("simulated-data-marker").outerHTML).toBe(emptyOthers);
  });
});
