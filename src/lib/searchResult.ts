import type { Place } from "./places";

export type SearchResult = { query: string; places: Place[]; failed: boolean };

/** While someone keeps typing, the places found so far are still likely to fit. */
function isContinued(previous: string, query: string) {
  const [a, b] = [previous.toLowerCase(), query.toLowerCase()];
  return a.startsWith(b) || b.startsWith(a);
}

/** What the last result means for the text that is in the search field now. */
export function resultFor(result: SearchResult | null, query: string) {
  const current = result?.query === query ? result : null;
  const usable = current ?? (result && isContinued(result.query, query) ? result : null);
  return {
    /** Keeps the previous places while searching, so the list doesn't flicker. */
    places: usable?.places ?? [],
    status: current === null ? "searching" : current.failed ? "failed" : "done",
  } as const;
}
