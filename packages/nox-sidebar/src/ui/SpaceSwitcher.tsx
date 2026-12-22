/** @jsxImportSource @solidjs/web */
import { createSignal, For } from "solid-js";
import { Icon } from "@nox/ui/Icon";
import { spaceIconNode } from "../model";
import { useSidebar } from "../state";
import { dropLine } from "./styles";
import { useServices } from "@nox/core/extensions";

const spaceMime = "application/x-nox-space";

const item = [
  "relative grid h-7 w-8 flex-none place-items-center rounded-[10px] text-fg-faint! [transition:background-color_140ms,color_140ms,box-shadow_140ms,scale_180ms_var(--ease-spring)] hover:bg-hover hover:text-fg-muted! active:scale-92 data-active:bg-active data-active:text-fg! data-active:shadow-active data-dragging:opacity-40",
  dropLine,
  "data-insert:after:rounded-[2px]",
  // Beside the space in the row, across it in the rail's column.
  "group-not-data-collapsed/sidebar:data-insert:after:inset-y-1 group-not-data-collapsed/sidebar:data-insert:after:w-0.5 group-not-data-collapsed/sidebar:data-[insert=after]:after:-right-0.5 group-not-data-collapsed/sidebar:data-[insert=before]:after:-left-0.5",
  "group-data-collapsed/sidebar:data-insert:after:inset-x-1 group-data-collapsed/sidebar:data-insert:after:h-0.5 group-data-collapsed/sidebar:data-[insert=after]:after:-bottom-0.5 group-data-collapsed/sidebar:data-[insert=before]:after:-top-0.5",
].join(" ");

/**
 * The spaces as a row of icons, like Zen's workspace dots. Click to switch
 * (the pages slide), right-click for the space menu, drag to reorder.
 */
export function SpaceSwitcher(props: { onPickSpace?: (id: string) => void }) {
  const { spaces } = useServices();
  const state = useSidebar();
  const [dragged, setDragged] = createSignal<string | null>(null);
  const [insert, setInsert] = createSignal<string | null>(null);

  const after = (event: DragEvent) => {
    const { left, top, width, height } = (
      event.currentTarget as HTMLElement
    ).getBoundingClientRect();
    // The collapsed rail stacks the switcher vertically.
    return state.railShown()
      ? event.clientY >= top + height / 2
      : event.clientX >= left + width / 2;
  };

  return (
    <div class="flex min-w-0 flex-[0_1_auto] items-center gap-0.5 overflow-x-auto scrollbar-none group-data-collapsed/sidebar:max-h-[40vh] group-data-collapsed/sidebar:flex-col group-data-collapsed/sidebar:overflow-x-hidden group-data-collapsed/sidebar:overflow-y-auto" role="tablist" aria-label="Spaces">
      <For each={spaces.state().spaces} keyed={(space) => space.id}>
        {(space) => (
          <button
            type="button"
            role="tab"
            class={item}
            data-sidebar-space={space().id}
            data-active={space().id === spaces.active().id ? "" : undefined}
            data-dragging={dragged() === space().id ? "" : undefined}
            data-insert={
              insert()?.startsWith(`before:${space().id}`)
                ? "before"
                : insert()?.startsWith(`after:${space().id}`)
                  ? "after"
                  : undefined
            }
            aria-selected={space().id === spaces.active().id ? "true" : "false"}
            aria-label={space().name}
            title={space().name}
            draggable="true"
            onClick={() =>
              props.onPickSpace
                ? props.onPickSpace(space().id)
                : spaces.switchTo(space().id)
            }
            onDragStart={(event) => {
              event.dataTransfer?.setData(spaceMime, space().id);
              if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
              setDragged(space().id);
            }}
            onDragEnd={() => {
              setDragged(null);
              setInsert(null);
            }}
            onDragOver={(event) => {
              const source = dragged();
              if (!source || source === space().id) return;
              event.preventDefault();
              if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
              setInsert(`${after(event) ? "after" : "before"}:${space().id}`);
            }}
            onDragLeave={() => setInsert(null)}
            onDrop={(event) => {
              const source = dragged();
              if (!source || source === space().id) return;
              event.preventDefault();
              spaces.moveSpace(source, space().id, after(event));
              setDragged(null);
              setInsert(null);
            }}
          >
            <Icon icon={spaceIconNode(space().icon)} size={15} />
          </button>
        )}
      </For>
    </div>
  );
}
