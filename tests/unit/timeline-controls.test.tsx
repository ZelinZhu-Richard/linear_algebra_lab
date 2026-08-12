import type { ComponentProps } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TimelineControls } from "@/components/lesson/TimelineControls";

function renderControls(
  overrides: Partial<ComponentProps<typeof TimelineControls>> = {},
) {
  const props: ComponentProps<typeof TimelineControls> = {
    value: 0,
    duration: 10,
    checkpoints: [
      { id: "start", label: "Start", time: 0 },
      { id: "middle", label: "Middle", time: 5 },
      { id: "end", label: "End", time: 10 },
    ],
    playing: false,
    speed: 1,
    reducedMotion: false,
    onValueChange: vi.fn(),
    onPlayingChange: vi.fn(),
    onSpeedChange: vi.fn(),
    onReducedMotionChange: vi.fn(),
    ...overrides,
  };
  render(<TimelineControls {...props} />);
  return props;
}

describe("TimelineControls", () => {
  it("supports checkpoint, seek, speed, and reduced-motion controls", async () => {
    const user = userEvent.setup();
    const props = renderControls();
    await user.click(screen.getByRole("button", { name: "Next checkpoint" }));
    expect(props.onValueChange).toHaveBeenCalledWith(5);
    await user.selectOptions(screen.getByLabelText("Speed"), "2");
    expect(props.onSpeedChange).toHaveBeenCalledWith(2);
    await user.click(screen.getByRole("checkbox", { name: "Reduced motion" }));
    expect(props.onReducedMotionChange).toHaveBeenCalledWith(true);
  });

  it("offers global playback shortcuts without stealing input keys", async () => {
    const user = userEvent.setup();
    const props = renderControls();
    await user.keyboard(" ");
    expect(props.onPlayingChange).toHaveBeenCalledWith(true);
    await user.keyboard("{ArrowRight}");
    expect(props.onValueChange).toHaveBeenCalledWith(5);

    const input = screen.getByRole("slider", { name: "Timeline position" });
    input.focus();
    vi.mocked(props.onValueChange).mockClear();
    await user.keyboard("{ArrowRight}");
    expect(props.onValueChange).not.toHaveBeenCalled();

    const lessonAction = document.createElement("button");
    const onLessonAction = vi.fn();
    lessonAction.textContent = "Apply preset";
    lessonAction.addEventListener("click", onLessonAction);
    document.body.append(lessonAction);
    lessonAction.focus();
    vi.mocked(props.onPlayingChange).mockClear();
    await user.keyboard(" ");
    expect(onLessonAction).toHaveBeenCalledOnce();
    expect(props.onPlayingChange).not.toHaveBeenCalled();
    lessonAction.remove();
  });
});
