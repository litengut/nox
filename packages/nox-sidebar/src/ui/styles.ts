/*
 * Tailwind class lists shared by the sidebar's parts.
 *
 * Text colors and sizes on buttons are marked important: zen.css resets every
 * button to `font: inherit; color: inherit` outside the cascade layers, which
 * beats plain utilities.
 */

/** The hairline edge that lets a field hold its shape on the gradient. */
export const fieldEdge = "shadow-[inset_0_0_0_0.5px_var(--field-edge)]";

/** A focused field: the active pill with a soft accent ring. */
export const fieldGlow = "shadow-[var(--active-shadow),0_0_0_2px_var(--accent-soft)]";

/**
 * The line showing where a dragged item lands, on elements that set
 * `data-insert` to "before" or "after". Add the line's size and position.
 */
export const dropLine =
  "data-insert:after:pointer-events-none data-insert:after:absolute data-insert:after:bg-accent";

/** A dashed-in spot that says what dropping here does. */
export const dropHint =
  "col-span-full flex min-h-[34px] items-center justify-center gap-1.5 rounded-[10px] text-[12px] text-fg-faint shadow-[inset_0_0_0_1.5px_var(--separator)] group-data-collapsed/sidebar:min-h-10 group-data-collapsed/sidebar:text-[0px]";

/** A small toggle in a row of filters. */
export const filterPill =
  "h-[26px] rounded-full px-[11px] text-[12px]! font-medium! text-fg-muted! hover:bg-hover hover:text-fg! data-active:bg-active data-active:text-fg! data-active:shadow-active";
