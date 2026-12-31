import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FORGET_AFTER_MS, keepCodes, keptCodes, subscribeCodes } from "@/components/admin/auth/kept-codes";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.runAllTimers();
  vi.useRealTimers();
});

describe("recovery codes outlive the redraw after the session cookie", () => {
  it("the form that takes the old one's place still gets them, only for the same invitation", () => {
    const old = subscribeCodes(() => {});
    keepCodes("invitation-a", ["AAAA", "BBBB"]);
    old();
    const next = subscribeCodes(() => {});
    vi.advanceTimersByTime(FORGET_AFTER_MS * 2);
    expect(keptCodes("invitation-a")).toEqual(["AAAA", "BBBB"]);
    expect(keptCodes("invitation-b")).toBeNull();
    next();
  });

  it("a form that is on screen hears of them, and they are forgotten once nothing shows them", () => {
    const tell = vi.fn();
    const leave = subscribeCodes(tell);
    keepCodes("setup", ["CCCC"]);
    expect(tell).toHaveBeenCalledOnce();
    leave();
    vi.advanceTimersByTime(FORGET_AFTER_MS + 1);
    expect(keptCodes("setup")).toBeNull();
  });
});
