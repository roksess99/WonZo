"use client";

// What a handling did, kept above the buttons that did it (WZ-7): after the
// page is refreshed those buttons, their card or the whole row can be gone,
// and the answer must not go with them. It names what it is about and stays
// when the owner moves to another page: a failed payment must not vanish.
// Sticks to the bottom of the screen, so it is seen wherever the owner was.

import { createContext, useCallback, useContext, useState, type FormEvent, type ReactNode } from "react";
import { Button, Notice } from "./ui";

export type Outcome = { tone: "good" | "danger"; text: string };
/** Called when a handling starts, with the number or name it is about; what it returns takes the answer. */
type Begin = (subject: string) => (outcome: Outcome) => void;

const Report = createContext<Begin>(() => () => {});
export const useBeginOutcome = () => useContext(Report);

// The pressed button is gone: the keyboard goes to the answer, without scrolling.
const focusAnswer = (el: HTMLDivElement | null) => el?.focus({ preventScroll: true });

export function Outcomes({ closeLabel, children }: { closeLabel: string; children: ReactNode }) {
  const [last, setLast] = useState<{ said: Outcome[]; n: number; focus: boolean } | null>(null);
  const begin = useCallback<Begin>((subject) => {
    const form = document.activeElement?.closest("form") ?? null;
    return (outcome) => {
      const active = document.activeElement;
      // Never out of a field elsewhere, where the owner is typing by now.
      const focus = !active || active === document.body || !!form?.contains(active);
      // Two handlings at once: what went wrong with the first stays next to the answer of the second.
      setLast((previous) => ({
        said: [...(previous?.said.filter((o) => o.tone === "danger") ?? []), { tone: outcome.tone, text: `${subject}: ${outcome.text}` }],
        focus,
        n: (previous?.n ?? 0) + 1,
      }));
    };
  }, []);
  // A new handling: what the previous one said is over, also when this one ends in a mistake next to a field.
  // Searching and filtering is looking, not handling.
  const clearOnSubmit = (e: FormEvent) => {
    const form = e.target as HTMLFormElement;
    if (form.getAttribute("method") !== "get" && !form.querySelector('input[type="search"]')) setLast(null);
  };
  return (
    <Report.Provider value={begin}>
      <div className="contents" onSubmit={clearOnSubmit}>
        {children}
      </div>
      {last ? (
        <div key={last.n} ref={last.focus ? focusAnswer : undefined} tabIndex={-1} className="sticky bottom-2 z-10">
          <Notice tone={last.said.some((o) => o.tone === "danger") ? "danger" : "good"}>
            {last.said.map((o, i) => (
              <p key={i} className="font-medium">
                {o.text}
              </p>
            ))}
            <div>
              <Button type="button" variant="link" onClick={() => setLast(null)}>
                {closeLabel}
              </Button>
            </div>
          </Notice>
        </div>
      ) : null}
    </Report.Provider>
  );
}
