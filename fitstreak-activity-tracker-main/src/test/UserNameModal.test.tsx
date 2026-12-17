import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserNameModal } from "@/components/fit/UserNameModal";

describe("UserNameModal", () => {
  it("requires a nonblank name and cannot be dismissed during welcome", () => {
    const onOpenChange = vi.fn();
    const onSave = vi.fn();
    render(
      <UserNameModal
        open
        mode="welcome"
        name=""
        error=""
        onOpenChange={onOpenChange}
        onSave={onSave}
      />,
    );

    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "  Mira  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith("Mira");
  });

  it("prefills the saved name and supports canceling edits", () => {
    const onOpenChange = vi.fn();
    render(
      <UserNameModal
        open
        mode="edit"
        name="Mira"
        error=""
        onOpenChange={onOpenChange}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Edit Name" })).toBeInTheDocument();
    expect(screen.getByLabelText("Your name")).toHaveValue("Mira");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
