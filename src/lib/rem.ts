/** Size of one rem in pixels: 16, unless the visitor chose another text size in the browser. */
export const remInPixels = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
