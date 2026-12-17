import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { EditableCombobox } from "@/components/fit/EditableCombobox";

const BODY_PARTS = ["Chest", "Back", "Legs"];

function ComboboxHarness() {
  const [value, setValue] = useState("Chest");
  return (
    <div>
      <label htmlFor="test-body-part">Body Part</label>
      <EditableCombobox
        id="test-body-part"
        label="Body Part"
        value={value}
        options={BODY_PARTS}
        onChange={setValue}
        placeholder="Choose or type"
        maxLength={60}
      />
      <button type="button">Outside</button>
    </div>
  );
}

describe("EditableCombobox", () => {
  it("opens all presets on click even when a value is already selected", () => {
    render(<ComboboxHarness />);

    fireEvent.click(screen.getByRole("combobox", { name: "Body Part" }));

    const listbox = screen.getByRole("listbox", { name: "Body Part options" });
    expect(within(listbox).getAllByRole("option")).toHaveLength(BODY_PARTS.length);
  });

  it("filters only after typing and restores all presets from the chevron", () => {
    render(<ComboboxHarness />);
    const input = screen.getByRole("combobox", { name: "Body Part" });

    fireEvent.click(input);
    fireEvent.change(input, { target: { value: "Ba" } });
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option", { name: "Back" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show Body Part options" }));
    expect(screen.getAllByRole("option")).toHaveLength(BODY_PARTS.length);
  });

  it("keeps custom text and closes on Escape or an outside pointer", () => {
    render(<ComboboxHarness />);
    const input = screen.getByRole("combobox", { name: "Body Part" });

    fireEvent.click(input);
    fireEvent.change(input, { target: { value: "Mobility" } });
    expect(input).toHaveValue("Mobility");
    expect(screen.getByText("No matching presets. Your custom value is kept.")).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.click(input);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("supports selecting a preset with the keyboard", () => {
    render(<ComboboxHarness />);
    const input = screen.getByRole("combobox", { name: "Body Part" });

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(input).toHaveValue("Back");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
