import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronDown } from "lucide-react";

interface Props {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
}

export function EditableCombobox({
  id,
  label,
  value,
  options,
  onChange,
  placeholder,
  maxLength,
}: Props) {
  const generatedId = useId();
  const listId = `${generatedId}-options`;
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const visibleOptions =
    query === null
      ? options
      : options.filter((option) =>
          option.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
        );

  const openFullList = () => {
    setQuery(null);
    setActiveIndex(-1);
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    setQuery(null);
    setActiveIndex(-1);
  };

  const selectOption = (option: string) => {
    onChange(option);
    closeList();
  };

  useEffect(() => {
    if (!open) return;
    const handleOutsidePointer = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery(null);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => document.removeEventListener("pointerdown", handleOutsidePointer);
  }, [open]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        closeList();
      }
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openFullList();
        setActiveIndex(
          options.length === 0 ? -1 : event.key === "ArrowDown" ? 0 : options.length - 1,
        );
        return;
      }
      if (visibleOptions.length === 0) return;
      setActiveIndex((current) => {
        if (event.key === "ArrowDown")
          return current < 0 ? 0 : (current + 1) % visibleOptions.length;
        return current < 0
          ? visibleOptions.length - 1
          : (current - 1 + visibleOptions.length) % visibleOptions.length;
      });
      return;
    }

    if (event.key === "Enter" && open && activeIndex >= 0) {
      event.preventDefault();
      const option = visibleOptions[activeIndex];
      if (option) selectOption(option);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse") event.preventDefault();
  };

  return (
    <div ref={rootRef} className="gym-combobox">
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-activedescendant={
          open && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
        }
        autoComplete="off"
        className="gym-input gym-combobox__input mt-1"
        value={value}
        onFocus={openFullList}
        onClick={openFullList}
        onChange={(event) => {
          onChange(event.target.value);
          setQuery(event.target.value);
          setActiveIndex(-1);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          if (event.relatedTarget instanceof Node && rootRef.current?.contains(event.relatedTarget))
            return;
          closeList();
        }}
        maxLength={maxLength}
        placeholder={placeholder}
      />
      <button
        type="button"
        className="gym-combobox__trigger"
        aria-label={`Show ${label} options`}
        aria-expanded={open}
        aria-controls={listId}
        onPointerDown={handlePointerDown}
        onClick={() => {
          inputRef.current?.focus();
          openFullList();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            closeList();
          }
        }}
      >
        <ChevronDown
          className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          id={listId}
          className="gym-combobox__list"
          role="listbox"
          aria-label={`${label} options`}
        >
          {visibleOptions.length > 0 ? (
            visibleOptions.map((option, index) => (
              <button
                key={option}
                id={`${listId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={value === option}
                tabIndex={-1}
                className={`gym-combobox__option ${activeIndex === index ? "is-active" : ""}`}
                onPointerDown={handlePointerDown}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectOption(option)}
              >
                {option}
              </button>
            ))
          ) : (
            <p className="gym-combobox__empty">No matching presets. Your custom value is kept.</p>
          )}
        </div>
      )}
    </div>
  );
}
