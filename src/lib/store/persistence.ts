import type { LifeData } from "@/lib/types";

/** Persistence adapter — swap for Supabase/Postgres later without touching the store. */
export interface PersistenceAdapter {
  load(): LifeData | null;
  save(data: LifeData): void;
  clear(): void;
}

const KEY = "life-portfolio:v1";

export const localStorageAdapter: PersistenceAdapter = {
  load() {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as LifeData) : null;
    } catch {
      return null;
    }
  },
  save(data) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(KEY, JSON.stringify(data));
  },
  clear() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(KEY);
  },
};
