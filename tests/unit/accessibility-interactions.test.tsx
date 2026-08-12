import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LessonFrame } from "@/components/lesson/LessonFrame";
import { CoordinatePlane } from "@/components/visualizations/CoordinatePlane";

describe("accessible visualization interactions", () => {
  it("treats fullscreen as an escapable, focus-contained dialog", async () => {
    const user = userEvent.setup();
    render(
      <LessonFrame
        eyebrow="Module"
        title="A lesson"
        concept="A concept"
        mode="explore"
        onModeChange={vi.fn()}
        onReset={vi.fn()}
        controls={<span>Controls</span>}
        visualization={<button type="button">Reset camera</button>}
        algebra={<span>Algebra</span>}
        notice={<span>Notice</span>}
        mistake={<span>Mistake</span>}
        workedExample={<span>Example</span>}
        quickCheck={<span>Check</span>}
        description="A test scene"
      />,
    );

    const openButton = screen.getByRole("button", {
      name: "Open fullscreen visualization",
    });
    await user.click(openButton);

    const dialog = screen.getByRole("dialog", {
      name: "Fullscreen interactive visualization",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      screen.getByRole("button", { name: "Exit fullscreen visualization" }),
    ).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open fullscreen visualization" }),
    ).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("lets a keyboard user move a draggable vector in exact snap increments", async () => {
    const user = userEvent.setup();
    const onVectorChange = vi.fn();
    render(
      <CoordinatePlane
        vectors={[{ x: 1, y: 2, label: "v" }]}
        onVectorChange={onVectorChange}
        snap={0.5}
      />,
    );

    const handle = screen.getByRole("button", { name: /Move v; x 1, y 2/ });
    handle.focus();
    await user.keyboard("{ArrowRight}");
    expect(onVectorChange).toHaveBeenLastCalledWith(0, { x: 1.5, y: 2 });
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(onVectorChange).toHaveBeenLastCalledWith(0, { x: 1, y: 1 });
  });
});
