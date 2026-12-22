/** @jsxImportSource @solidjs/web */
import { Search } from "lucide";
import { Icon } from "@nox/ui/Icon";
import { Kbd } from "@nox/ui/Kbd";
import { fieldEdge } from "./styles";
import { useServices } from "@nox/core/extensions";

/**
 * Looks like the search field, but opens the command palette, where notes,
 * `#tags`, properties and commands are searched and queries saved.
 */
export function SearchBox() {
  const { commands, ui } = useServices();
  const key = () => commands.keyLabel("workbench.palette");

  return (
    <section class="flex-none px-gap pb-1.5 group-not-data-railed/sidebar:p-0" aria-label="Search">
      <button
        type="button"
        class={`${fieldEdge} flex min-h-9 w-full cursor-text items-center gap-1.5 rounded-md bg-field py-1 pr-1.5 pl-3 text-start text-fg-faint! app-no-drag [transition:background-color_140ms,box-shadow_160ms_var(--ease-out)] hover:bg-field-hover focus-visible:bg-active focus-visible:shadow-[var(--active-shadow),0_0_0_2px_var(--accent-soft)] focus-visible:outline-none!`}
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        onClick={() => {
          ui.setPaletteQuery("");
          ui.setPaletteOpen(true);
        }}
      >
        <Icon icon={Search} size={14} class="text-fg-faint" />
        <span class="min-w-0 flex-1 truncate">Search notes, #tags, properties…</span>
        <Kbd class="flex-none text-fg-muted">{key()}</Kbd>
      </button>
    </section>
  );
}
