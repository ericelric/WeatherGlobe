import type { ReactNode } from "react";
import type { Condition } from "@/lib/weather";

const CLOUD = "M7 17.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.1 3.5 3.5 0 0 1-.2 6.9Z";
const HIGH_CLOUD = "M7 14a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6 1.1A3.5 3.5 0 0 1 17 14Z";
const MOON = "M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7Z";

const SUN = (
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </>
);

const SHAPES: Record<Exclude<Condition, "clear" | "partly-cloudy">, ReactNode> = {
  cloudy: <path d={CLOUD} />,
  fog: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="M5 17.5h14M7.5 20.5h9" />
    </>
  ),
  drizzle: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="M9 17.5v1M12 19.5v1M15 17.5v1" />
    </>
  ),
  rain: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="m8.5 17-1 3.5M12.5 17l-1 3.5M16.5 17l-1 3.5" />
    </>
  ),
  snow: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="M8 17.5h.01M12 17.5h.01M16 17.5h.01M10 20.5h.01M14 20.5h.01" strokeWidth="2.2" />
    </>
  ),
  thunderstorm: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="m12.5 14-2.5 4h4l-2.5 4" />
    </>
  ),
};

function iconShape(condition: Condition, isDay: boolean) {
  if (condition === "clear") return isDay ? SUN : <path d={MOON} />;
  if (condition === "partly-cloudy") {
    return (
      <>
        {isDay ? (
          <path d="M14.2 8.4a3.5 3.5 0 1 1 4.6 4.4M16.8 2.5v1.3M22 8.5h-1.3M20.6 4.4l-.9.9M12.7 4.4l.9.9" />
        ) : (
          <path d="M21 9.6A5 5 0 0 1 15 3.5a5 5 0 0 0-1.6 3.6" />
        )}
        <path d="M6.5 20a3.5 3.5 0 0 1-.3-7 4.8 4.8 0 0 1 9.2 1A3 3 0 0 1 15.2 20Z" />
      </>
    );
  }
  return SHAPES[condition];
}

type Props = { condition: Condition; isDay?: boolean; className?: string };

/** Decorative: always shown next to a text description. */
export function WeatherIcon({ condition, isDay = true, className }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {iconShape(condition, isDay)}
    </svg>
  );
}
