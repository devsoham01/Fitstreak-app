import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkoutTimer } from "@/components/fit/WorkoutTimer";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("WorkoutTimer", () => {
  it("sends the elapsed duration when paused", () => {
    const onSaveToLog = vi.fn();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));

    render(<WorkoutTimer onSaveToLog={onSaveToLog} />);
    fireEvent.change(screen.getByLabelText("Activity"), { target: { value: "Running" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    vi.setSystemTime(new Date("2026-01-01T12:02:30Z"));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));

    expect(onSaveToLog).toHaveBeenCalledWith("Running", 150_000, "pause");
  });

  it("sends elapsed minutes even when no activity is selected", () => {
    const onSaveToLog = vi.fn();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));

    render(<WorkoutTimer onSaveToLog={onSaveToLog} />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    vi.setSystemTime(new Date("2026-01-01T12:01:00Z"));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));

    expect(onSaveToLog).toHaveBeenCalledWith("", 60_000, "pause");
  });

  it("sends the exact elapsed duration when Save to Log is clicked", () => {
    const onSaveToLog = vi.fn();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));

    render(<WorkoutTimer onSaveToLog={onSaveToLog} />);
    fireEvent.change(screen.getByLabelText("Activity"), { target: { value: "Running" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    vi.setSystemTime(new Date("2026-01-01T12:00:59Z"));
    fireEvent.click(screen.getByRole("button", { name: "Save to Log" }));

    expect(onSaveToLog).toHaveBeenCalledWith("Running", 59_000, "save");
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(screen.getByText("Timer paused")).toBeInTheDocument();
  });

  it("resets elapsed time and stops when the reset token changes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));

    const onSaveToLog = vi.fn();
    const { rerender } = render(<WorkoutTimer resetToken={0} onSaveToLog={onSaveToLog} />);
    fireEvent.change(screen.getByLabelText("Activity"), { target: { value: "Running" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    vi.setSystemTime(new Date("2026-01-01T12:02:30Z"));
    rerender(<WorkoutTimer resetToken={1} onSaveToLog={onSaveToLog} />);

    expect(screen.getByLabelText("Elapsed time")).toHaveTextContent("00:00");
    expect(screen.getByText("Ready when you are")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(screen.getByLabelText("Activity")).toHaveValue("Running");
  });
});
