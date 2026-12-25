import { useSyncExternalStore } from "react";
import type { Units } from "./weather";

const STORAGE_KEY = "units";

const listeners = new Set<() => void>();
/** Read from the browser's storage once. Without access to it, the choice lasts until the page reloads. */
let units: Units | null = null;

function readUnits(): Units {
  if (units) return units;
  try {
    units = localStorage.getItem(STORAGE_KEY) === "imperial" ? "imperial" : "metric";
  } catch {
    units = "metric";
  }
  return units;
}

function setUnits(next: Units) {
  units = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The chosen units, remembered for the next visit. */
export function useUnits() {
  return [useSyncExternalStore(subscribe, readUnits, () => "metric" as const), setUnits] as const;
}
