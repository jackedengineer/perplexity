import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { onReturn } from "@/components/conversations/on-return";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
it("calls back when the person returns, throttled, and never on its own", () => {
  vi.useFakeTimers();
  const win = new EventTarget(), doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("window", win); vi.stubGlobal("document", doc);
  const callback = vi.fn(), stop = onReturn(callback);
  vi.advanceTimersByTime(24 * 3600_000);
  expect(callback).not.toHaveBeenCalled();
  win.dispatchEvent(new Event("focus")); doc.dispatchEvent(new Event("visibilitychange"));
  expect(callback).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(15_000); doc.visibilityState = "hidden"; doc.dispatchEvent(new Event("visibilitychange"));
  expect(callback).toHaveBeenCalledTimes(1);
  doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange"));
  expect(callback).toHaveBeenCalledTimes(2);
  stop(); vi.advanceTimersByTime(60_000); win.dispatchEvent(new Event("focus"));
  expect(callback).toHaveBeenCalledTimes(2);
});

// An interval in the browser becomes a query every few seconds for as long as a tab stays open,
// and Neon's compute only sleeps after five idle minutes. Use onReturn, or a bounded setTimeout.
it("has no repeating timers in components", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap(name => { const path = join(dir, name); return statSync(path).isDirectory() ? files(path) : [path]; });
  expect(files("src/components").filter(path => /\bsetInterval\(/u.test(readFileSync(path, "utf8")))).toEqual([]);
});
