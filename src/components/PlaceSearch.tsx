import { type KeyboardEvent, useId, useRef, useState } from "react";
import type { Place } from "@/lib/places";
import { usePlaceSearch } from "@/lib/usePlaceSearch";

type Props = { onSelect: (place: Place) => void; onFocus: () => void };

export function PlaceSearch({ onSelect, onFocus }: Props) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  /** Enter was pressed before the places had loaded. */
  const enterPressed = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;

  const select = (place: Place) => {
    onSelect(place);
    setInput("");
    setOpen(false);
    // Closes the on-screen keyboard, which would cover the forecast.
    if (window.matchMedia("(pointer: coarse)").matches) inputRef.current?.blur();
  };

  const { active, places, status, retry } = usePlaceSearch(input, (found) => {
    setHighlighted(0);
    if (enterPressed.current && found.length > 0) select(found[0]);
    enterPressed.current = false;
  });
  const showResults = open && active;
  const showList = showResults && places.length > 0;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      setOpen(false);
      enterPressed.current = false;
    }
    if (event.key === "Enter" && showResults && status === "failed") retry();
    // The list still belongs to the previous text, unless someone moved through it on purpose.
    if (event.key === "Enter" && showResults && status === "searching" && highlighted === 0) {
      enterPressed.current = true;
      return;
    }
    if (!showList) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlighted((index) => (index + step + places.length) % places.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      select(places[highlighted] ?? places[0]);
    }
  };

  return (
    // Not positioned itself, so the results are as wide as the bar around it.
    <div className="h-full min-w-0 flex-1">
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search for a city"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList ? optionId(highlighted) : undefined}
        placeholder="Search for a city"
        autoComplete="off"
        spellCheck={false}
        value={input}
        onChange={(event) => {
          setInput(event.target.value);
          setHighlighted(0);
          setOpen(true);
          enterPressed.current = false;
        }}
        onFocus={() => {
          setOpen(true);
          onFocus();
        }}
        onBlur={() => {
          setOpen(false);
          enterPressed.current = false;
        }}
        onKeyDown={onKeyDown}
        // The space on the right is for the location button.
        className="h-full w-full rounded-r-full pr-12 pl-4.5 text-base text-ellipsis outline-none placeholder:text-(--muted) sm:pl-3 sm:text-sm"
      />
      <div className="panel absolute inset-x-0 z-10 overflow-hidden rounded-2xl max-sm:bottom-full max-sm:mb-2 max-sm:max-h-[calc(100dvh-var(--dock)-7.75rem)] max-sm:overflow-y-auto sm:top-full sm:mt-2" hidden={!showResults}>
        <ul id={listId} role="listbox" aria-label="Places" hidden={!showList} aria-busy={status === "searching"} className={`p-1.5 transition-opacity ${status === "searching" ? "opacity-50 delay-300" : ""}`}>
          {places.map((place, index) => (
            <li
              key={`${place.lat},${place.lon}`}
              id={optionId(index)}
              role="option"
              aria-selected={index === highlighted}
              // Keeps focus in the input, so the list doesn't close before the click arrives.
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setHighlighted(index)}
              onClick={() => select(place)}
              className="cursor-pointer rounded-xl px-3 py-2 aria-selected:bg-(--panel-border)"
            >
              <span className="block text-sm">{place.name}</span>
              <span className="block text-xs text-(--muted)">{place.detail}</span>
            </li>
          ))}
        </ul>
        <p role="status" hidden={showList} className="px-4.5 py-3 text-sm text-(--muted)">
          {showResults && !showList && MESSAGES[status]}
        </p>
        {showResults && status === "failed" && (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={retry}
            className="mx-4.5 mb-3 cursor-pointer rounded-full border border-(--panel-border) px-3 py-1.5 text-sm hover:bg-(--panel-border)"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

const MESSAGES = {
  searching: "Searching…",
  failed: "Search isn’t available right now.",
  done: "No places found. Check the spelling.",
};
