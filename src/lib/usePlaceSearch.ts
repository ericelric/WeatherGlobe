import { useEffect, useEffectEvent, useState } from "react";
import { type Place, searchPlaces } from "./places";
import { resultFor, type SearchResult } from "./searchResult";

const DEBOUNCE_MS = 250;
const MIN_LENGTH = 2;

/** `onFound` is called with the places when a search has finished. */
export function usePlaceSearch(input: string, onFound: (places: Place[]) => void) {
  const query = input.trim();
  const active = query.length >= MIN_LENGTH;
  const [result, setResult] = useState<SearchResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const found = useEffectEvent(onFound);

  const { places, status } = resultFor(active ? result : null, query);
  // Searching again for the same text would reset the choice someone is making in the list.
  const needsSearch = active && status !== "done";

  useEffect(() => {
    if (!needsSearch) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchPlaces(query, controller.signal).then(
        (places) => {
          setResult({ query, places, failed: false });
          found(places);
        },
        () => {
          if (!controller.signal.aborted) setResult({ query, places: [], failed: true });
        },
      );
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [needsSearch, query, attempt]);

  return {
    active,
    places,
    status,
    retry: () => {
      setResult(null);
      setAttempt((count) => count + 1);
    },
  };
}
