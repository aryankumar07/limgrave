import { useSyncExternalStore } from "react";
import { dice } from "./dice";
import { ink } from "./ink";
import { roughen } from "./roughen";
import type { NameFx } from "./shared";
import { smoke } from "./smoke";

/** Hover effects for the name. Visitors start on the first; Cmd/Ctrl + L on the home page moves to the
 *  next (HomeCanvas), and the choice is remembered. */
export const EFFECTS: NameFx[] = [roughen, dice, smoke, ink];

const KEY = "name-fx";
let current: number | null = null;
const listeners = new Set<() => void>();

function read(): number {
  if (current === null) {
    current = 0;
    try {
      const saved = Number(localStorage.getItem(KEY));
      if (EFFECTS[saved]) current = saved;
    } catch {}
  }
  return current;
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function nextFx() {
  current = (read() + 1) % EFFECTS.length;
  try {
    localStorage.setItem(KEY, String(current));
  } catch {}
  listeners.forEach((cb) => cb());
}
export function useFx(): number {
  return useSyncExternalStore(subscribe, read, () => 0);
}
