import { useEffect, useState, type FormEvent } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

interface Props {
  open: boolean;
  mode: "welcome" | "edit";
  name: string;
  error: string;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string) => void;
}

export function UserNameModal({ open, mode, name, error, onOpenChange, onSave }: Props) {
  const [draft, setDraft] = useState("");
  const isWelcome = mode === "welcome";
  const title = isWelcome ? "Welcome to FitStreak" : "Edit Name";

  useEffect(() => {
    if (open) setDraft(isWelcome ? "" : name);
  }, [open, isWelcome, name]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSave(trimmed);
  };

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (isWelcome && !nextOpen) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-[70] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-[#151a20] p-6 text-white shadow-2xl sm:p-8"
          onEscapeKeyDown={(event) => {
            if (isWelcome) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (isWelcome) event.preventDefault();
          }}
        >
          <div className="mb-6">
            <DialogPrimitive.Title className="font-display text-2xl font-bold tracking-tight">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-2 text-sm leading-6 text-white/60">
              {isWelcome
                ? "What should we call you?"
                : "Update the name shown in your FitStreak headers and messages."}
            </DialogPrimitive.Description>
          </div>
          <form onSubmit={submit} className="space-y-5">
            <label
              htmlFor="fitstreak-user-name"
              className="block text-sm font-semibold text-white/85"
            >
              Your name
              <input
                id="fitstreak-user-name"
                autoFocus
                autoComplete="given-name"
                maxLength={60}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="gym-input mt-2"
                placeholder="Enter your name"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {!isWelcome && (
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="gym-button gym-button--quiet"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={!draft.trim()}
                className="gym-button gym-button--accent disabled:cursor-not-allowed disabled:opacity-45"
              >
                Save
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
