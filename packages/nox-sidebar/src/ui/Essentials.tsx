/** @jsxImportSource @solidjs/web */
import { Star } from "lucide";
import { For, Show } from "solid-js";
import { Icon } from "@nox/ui/Icon";
import { tabMime } from "@nox/ui/dragMime";
import { useSidebar } from "../state";
import { dropHint, fieldEdge } from "./styles";
import { useServices } from "@nox/core/extensions";

/**
 * Essentials: tiles pinned above the space pages, shared by every space.
 * Drop a dragged tab here to add it.
 */
export function Essentials() {
  const { spaces } = useServices();
  const state = useSidebar();
  const canDrop = () => {
    const dragged = state.draggedTab();
    return !!dragged && !spaces.essentials().some((tab) => tab.key === dragged);
  };
  const visible = () => spaces.essentials().length > 0 || canDrop();

  return (
    <Show when={visible()}>
      <section
        class="grid flex-none grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2 px-gap pt-0.5 pb-2 group-data-collapsed/sidebar:grid-cols-[1fr] group-data-collapsed/sidebar:pb-1.5 group-not-data-railed/sidebar:p-0 data-drop-target:rounded-[14px] data-drop-target:shadow-[0_0_0_2px_var(--accent-soft),inset_0_0_0_1.5px_var(--accent)]"
        aria-label="Essentials"
        data-drop-target={state.dropTarget() === "essentials" ? "" : undefined}
        data-empty={spaces.essentials().length ? undefined : ""}
        onDragOver={(event) => {
          if (!canDrop()) return;
          event.preventDefault();
          if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
          state.setDropTarget("essentials");
        }}
        onDragLeave={(event) => state.leaveDropTarget(event)}
        onDrop={(event) => {
          const dragged = state.draggedTab();
          if (!dragged || !canDrop()) return;
          event.preventDefault();
          spaces.toggleEssential(dragged);
          state.endDrag();
        }}
      >
        <For each={spaces.essentials()} keyed={(tab) => tab.key}>
          {(tab) => (
            <button
              type="button"
              class={`${fieldEdge} grid h-[42px] min-w-0 place-items-center rounded-md bg-[color-mix(in_oklch,var(--field)_80%,transparent)] text-fg-muted! [transition:background-color_120ms,color_120ms,scale_160ms_var(--ease-spring),box-shadow_120ms] group-data-collapsed/sidebar:h-10 hover:bg-field-hover hover:text-fg! active:scale-94 data-active:bg-active data-active:text-fg! data-active:shadow-active`}
              data-sidebar-note={tab().key}
              data-essential=""
              data-active={spaces.activeKey() === tab().key ? "" : undefined}
              aria-current={spaces.activeKey() === tab().key ? "page" : undefined}
              aria-label={tab().title}
              title={tab().title}
              draggable="true"
              onClick={() => spaces.open(tab().ref)}
              onDragStart={(event) => {
                const current = tab();
                if (current.ref.type === "note")
                  event.dataTransfer?.setData(tabMime, current.ref.id);
                if (event.dataTransfer) event.dataTransfer.effectAllowed = "copy";
                state.setDraggedTab(current.key);
              }}
              onDragEnd={() => state.endDrag()}
            >
              <Icon icon={tab().icon} size={17} />
            </button>
          )}
        </For>
        <Show when={!spaces.essentials().length}>
          <div class={dropHint}>
            <Icon icon={Star} size={13} />
            Drop to add to Essentials
          </div>
        </Show>
      </section>
    </Show>
  );
}
