import type { ComponentProps } from "react";

/** Needs a position in `className`, because the invisible edge that makes it easier to tap is placed from it. */
export function CloseButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`focus-ring grid size-9 cursor-pointer place-items-center rounded-full before:absolute before:-inset-1 hover:bg-(--panel-border) ${className}`}
      {...props}
    >
      <svg viewBox="0 0 24 24" className="size-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>
  );
}
