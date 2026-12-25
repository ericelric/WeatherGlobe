import { useState } from "react";
import { type Place, pointPlace } from "@/lib/places";

type Props = {
  /** Returns a check whether the location is still wanted when it arrives. */
  onStart: () => () => boolean;
  onLocate: (place: Place) => void;
  onError: (message: string) => void;
};

export function LocateButton({ onStart, onLocate, onError }: Props) {
  const [locating, setLocating] = useState(false);

  const locate = () => {
    const isWanted = onStart();
    if (!("geolocation" in navigator)) {
      onError("Your browser doesn’t support location. Search for a city instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        if (!isWanted()) return;
        onLocate(pointPlace(coords.latitude, coords.longitude, "My location"));
      },
      (error) => {
        setLocating(false);
        if (!isWanted()) return;
        onError(
          error.code === error.PERMISSION_DENIED
            ? "Location access is blocked. Allow it in your browser, or search for a city."
            : "Your location couldn’t be found. Try again, or search for a city.",
        );
      },
      { timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  };

  return (
    <button
      type="button"
      onClick={(event) => {
        // Not every browser does this on a click. It closes the on-screen keyboard of the search.
        event.currentTarget.focus();
        locate();
      }}
      disabled={locating}
      aria-label={locating ? "Finding your location" : "Use my location"}
      title="Use my location"
      // The invisible edge makes the button easier to tap.
      className="focus-ring absolute top-1.25 right-1.25 grid size-9 cursor-pointer place-items-center rounded-full before:absolute before:-inset-1 hover:bg-(--panel-border) disabled:cursor-wait"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        aria-hidden="true"
        className={`size-5 ${locating ? "motion-safe:animate-pulse" : ""}`}
      >
        <circle cx="12" cy="12" r="6.5" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
        <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
      </svg>
    </button>
  );
}
