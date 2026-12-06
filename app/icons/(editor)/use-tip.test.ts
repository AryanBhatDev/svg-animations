import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TIP_DELAY, TIP_GRACE, useTip } from "./use-tip";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useTip", () => {
  it("waits before the first tip a pointer asks for, and it animates in", () => {
    const { result } = renderHook(() => useTip<string>());
    act(() => result.current.show("bell", "pointer"));
    expect(result.current.tip).toBeNull();
    act(() => vi.advanceTimersByTime(TIP_DELAY - 1));
    expect(result.current.tip).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.tip).toEqual({ value: "bell", instant: false });
  });

  it("a pointer sweeping across tiles shows nothing until it rests", () => {
    const { result } = renderHook(() => useTip<string>());
    for (const name of ["a", "b", "c"]) {
      act(() => result.current.show(name, "pointer"));
      act(() => vi.advanceTimersByTime(TIP_DELAY / 2));
      act(() => result.current.hide());
    }
    act(() => vi.advanceTimersByTime(TIP_DELAY * 2));
    expect(result.current.tip).toBeNull();
  });

  it("once a tip is open, the next tile's opens at once, with no animation", () => {
    const { result } = renderHook(() => useTip<string>());
    act(() => result.current.show("bell", "pointer"));
    act(() => vi.advanceTimersByTime(TIP_DELAY));
    act(() => result.current.hide());
    act(() => result.current.show("bell-off", "pointer"));
    expect(result.current.tip).toEqual({ value: "bell-off", instant: true });
  });

  it("the grace runs out: a later hover waits again", () => {
    const { result } = renderHook(() => useTip<string>());
    act(() => result.current.show("bell", "pointer"));
    act(() => vi.advanceTimersByTime(TIP_DELAY));
    act(() => result.current.hide());
    act(() => vi.advanceTimersByTime(TIP_GRACE + 1));
    act(() => result.current.show("bell-off", "pointer"));
    expect(result.current.tip).toBeNull();
  });

  it("keyboard focus shows the tip at once, with no animation", () => {
    const { result } = renderHook(() => useTip<string>());
    act(() => result.current.show("bell", "focus"));
    expect(result.current.tip).toEqual({ value: "bell", instant: true });
  });

  it("hiding cancels a pending tip", () => {
    const { result } = renderHook(() => useTip<string>());
    act(() => result.current.show("bell", "pointer"));
    act(() => result.current.hide());
    act(() => vi.advanceTimersByTime(TIP_DELAY));
    expect(result.current.tip).toBeNull();
  });
});
