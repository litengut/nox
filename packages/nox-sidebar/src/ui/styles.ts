/*
 * Tailwind class lists shared by the sidebar's parts.
 *
 * Text colors and sizes on buttons are marked important: zen.css resets every
 * button to `font: inherit; color: inherit` outside the cascade layers, which
 * beats plain utilities.
 */

/** One page in the sidebar's sideways scroller: a space, or the Library's slot. */
export const page =
  "flex h-full min-w-0 flex-[0_0_100%] snap-start snap-always flex-col px-gap [contain:layout_style]";

/** The hairline edge that lets a field hold its shape on the gradient. */
export const fieldEdge = "shadow-[inset_0_0_0_0.5px_var(--field-edge)]";

/**
 * The line showing where a dragged item lands, on elements that set
 * `data-insert` to "before" or "after". Add the line's size and position.
 */
export const dropLine =
  "data-insert:after:pointer-events-none data-insert:after:absolute data-insert:after:bg-accent";

/** A dashed-in spot that says what dropping here does. */
export const dropHint =
  "col-span-full flex min-h-[34px] items-center justify-center gap-1.5 rounded-[10px] text-[12px] text-fg-faint shadow-[inset_0_0_0_1.5px_var(--separator)] group-data-collapsed/sidebar:min-h-10 group-data-collapsed/sidebar:text-[0px]";

/**
 * Text that fades and shrinks to nothing in the rail rather than popping. The
 * transition is the one of the state being entered, so text hides quickly while
 * the rail narrows and appears once the sidebar has widened again.
 */
export const railFade =
  "max-w-full overflow-hidden [transition:max-width_var(--sidebar-motion),opacity_160ms_var(--ease-out)_100ms,visibility_0s] group-data-collapsed/sidebar:invisible group-data-collapsed/sidebar:max-w-0 group-data-collapsed/sidebar:opacity-0 group-data-collapsed/sidebar:[transition:max-width_var(--sidebar-motion),opacity_100ms_var(--ease-out),visibility_0s_var(--sidebar-motion)]";

/** A sidebar row: a tab, a folder, a note, New note. Override it with `cn`. */
export const row =
  "group/row relative flex h-(--row) w-full min-w-0 items-center gap-2.5 rounded-md px-3 text-left text-[13.5px]! font-[450]! text-fg! transition-[background-color,box-shadow] duration-120 group-data-collapsed/sidebar:justify-center group-data-collapsed/sidebar:gap-0 group-data-collapsed/sidebar:px-0 hover:bg-hover disabled:opacity-50 data-active:bg-active data-active:shadow-active data-drop-target:bg-accent-soft data-drop-target:shadow-[inset_0_0_0_1.5px_var(--accent)]";
export const rowIcon = "text-fg-muted group-data-active/row:text-fg";
export const rowLabel = `${railFade} min-w-0 flex-1 text-left text-ellipsis whitespace-nowrap`;

/** A note among others: lighter than the folders around it. */
export const noteRow = "h-[30px] font-normal! text-fg-muted! hover:text-fg! data-active:text-fg!";
export const noteRowIcon = "text-fg-faint group-data-active/row:text-fg";

export const hint = "mx-2.5 my-1 text-[11.5px] text-fg-faint";

/** A small toggle in a row of filters. */
export const filterPill =
  "h-[26px] rounded-full px-[11px] text-[12px]! font-medium! text-fg-muted! hover:bg-hover hover:text-fg! data-active:bg-active data-active:text-fg! data-active:shadow-active";
