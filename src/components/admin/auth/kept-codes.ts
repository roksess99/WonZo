// The recovery codes of a new account, kept in this tab's memory until they
// have been read. Accepting an invitation sets the session cookie, and Next.js
// then draws the page again: the invitation is used up and the panel's menu
// appears, so the form and its state are gone — with the codes, which exist
// only once. Never in storage, a URL or a log. Gone as soon as nothing on
// screen shows them any more, or the page is loaded anew.

type Kept = { of: string; codes: string[] };

let kept: Kept | null = null;
const readers = new Set<() => void>();
/** Long enough for the redraw to put the new form in the place of the old one. */
export const FORGET_AFTER_MS = 1_000;

/** `of` is the page they belong to: another invitation in the same tab never shows them. */
export function keepCodes(of: string, codes: string[]): void {
  kept = { of, codes };
  for (const tell of readers) tell();
}

export const keptCodes = (of: string): string[] | null => (kept?.of === of ? kept.codes : null);

export function subscribeCodes(tell: () => void): () => void {
  readers.add(tell);
  return () => {
    readers.delete(tell);
    setTimeout(() => {
      if (!readers.size) kept = null;
    }, FORGET_AFTER_MS);
  };
}
