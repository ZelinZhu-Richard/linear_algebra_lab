import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  applyHomeGridLinearMap,
  HomeOverview,
  HOME_OVERVIEW_TIMELINE,
  homeOverviewStageEndpoint,
  homeOverviewStageStart,
  sampleHomeOverviewFrame,
} from "@/components/home/HomeOverview";
import { sampleTimeline } from "@/lib/animation/timeline";
import { HOME_OVERVIEW } from "@/lib/content";
import { useLabStore } from "@/lib/state/lab-store";

beforeEach(() => {
  window.localStorage.clear();
  useLabStore.getState().setReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("HomeOverview", () => {
  it("plays, pauses, navigates checkpoints, restarts, and skips to the basis", () => {
    vi.useFakeTimers();
    render(<HomeOverview />);

    expect(screen.getByText(HOME_OVERVIEW[0].label)).toBeVisible();
    expect(screen.getByLabelText(HOME_OVERVIEW[0].equation)).toBeVisible();
    expect(screen.getByText("One connected story · 1/10")).toBeVisible();
    expect(screen.getByRole("button", { name: "Pause" })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Previous/ })).toBeDisabled();

    act(() => vi.advanceTimersByTime(2_800));
    expect(screen.getByText(HOME_OVERVIEW[1].label)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Play" })).toBeEnabled();
    act(() => vi.advanceTimersByTime(5_600));
    expect(screen.getByText(HOME_OVERVIEW[1].label)).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByText(HOME_OVERVIEW[2].label)).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", {
        name: `Show checkpoint 5: ${HOME_OVERVIEW[4].label}`,
      }),
    );
    expect(screen.getByText(HOME_OVERVIEW[4].label)).toBeVisible();
    expect(screen.getByTestId("overview-linear-grid")).toHaveAttribute(
      "data-linear-map",
      "1,0.25,-0.18,0.82",
    );
    expect(screen.getByTestId("overview-linear-grid")).toHaveAttribute(
      "transform",
      "translate(120 350) matrix(1 0.25 -0.18 0.82 0 0) translate(-120 -350)",
    );
    expect(
      screen.getByRole("button", {
        name: `Show checkpoint 5: ${HOME_OVERVIEW[4].label}`,
      }),
    ).toHaveAttribute("aria-current", "step");

    fireEvent.click(screen.getByRole("button", { name: "Skip to basis" }));
    expect(screen.getByText(HOME_OVERVIEW.at(-1)!.label)).toBeVisible();
    expect(screen.getByRole("button", { name: /Next/ })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByText(HOME_OVERVIEW[0].label)).toBeVisible();
    expect(screen.getByRole("button", { name: "Play" })).toBeEnabled();
  });

  it("samples endpoint states immediately while preserving reduced-motion navigation", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: query === "(prefers-reduced-motion: reduce)",
          media: query,
          onchange: null,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          addListener: vi.fn(),
          removeListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }) as MediaQueryList,
    );
    render(<HomeOverview />);

    const scene = screen.getByRole("img", {
      name: `${HOME_OVERVIEW[0].label}. ${HOME_OVERVIEW[0].caption}`,
    });
    expect(scene).toHaveAttribute("data-reduced-motion", "true");

    await user.click(screen.getByRole("button", { name: /Next/ }));
    expect(screen.getByText(HOME_OVERVIEW[1].label)).toBeVisible();
    expect(
      screen.getByRole("img", {
        name: `${HOME_OVERVIEW[1].label}. ${HOME_OVERVIEW[1].caption}`,
      }),
    ).toBeVisible();
  });
});

describe("home overview timeline", () => {
  it("delegates continuous frames to sampleTimeline and reaches exact endpoints", () => {
    const transformStart = homeOverviewStageStart(4);
    const transformEndpoint = homeOverviewStageEndpoint(4);
    const midpoint = (transformStart + transformEndpoint) / 2;

    const sampled = sampleHomeOverviewFrame(midpoint, false);
    const directlySampled = sampleTimeline(HOME_OVERVIEW_TIMELINE, midpoint);
    expect(sampled).toEqual(directlySampled);

    const startGrid = sampleHomeOverviewFrame(transformStart, false).objects
      .scene!.grid;
    const middleGrid = sampled.objects.scene!.grid;
    const endGrid = sampleHomeOverviewFrame(transformEndpoint, false).objects
      .scene!.grid;
    expect(startGrid).toMatchObject({ a: 1, b: 0, c: 0, d: 1 });
    expect(middleGrid.b).toBeGreaterThan(0);
    expect(middleGrid.b).toBeLessThan(0.25);
    expect(middleGrid.c).toBeLessThan(0);
    expect(middleGrid.c).toBeGreaterThan(-0.18);
    expect(endGrid).toMatchObject({ a: 1, b: 0.25, c: -0.18, d: 0.82 });

    const initial = sampleHomeOverviewFrame(0, false).objects.scene!;
    const final = sampleHomeOverviewFrame(
      HOME_OVERVIEW_TIMELINE.durationMs,
      false,
    ).objects.scene!;
    expect(initial.vectorOneOpacity).toBe(1);
    expect(initial.basisOpacity).toBe(0);
    expect(final.basisOpacity).toBe(1);
    expect(final.grid).toMatchObject({ a: 1, b: 0.25, c: -0.18, d: 0.82 });
  });

  it("keeps the origin fixed and snaps to valid endpoints for reduced motion", () => {
    const transformStart = homeOverviewStageStart(4);
    const animated = sampleHomeOverviewFrame(transformStart, false).objects
      .scene!.grid;
    const reduced = sampleHomeOverviewFrame(transformStart, true).objects.scene!
      .grid;

    expect(animated).toMatchObject({ a: 1, b: 0, c: 0, d: 1 });
    expect(reduced).toMatchObject({ a: 1, b: 0.25, c: -0.18, d: 0.82 });
    expect(applyHomeGridLinearMap(reduced, [0, 0])).toEqual([0, 0]);
  });
});
