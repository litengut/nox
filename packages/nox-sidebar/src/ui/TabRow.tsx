/** @jsxImportSource @solidjs/web */
import { X } from "lucide";
import { createSignal, onSettled, Show } from "solid-js";
import { parseTabKey } from "@nox/core/spaces";
import { cn } from "@nox/ui/cn";
import { Icon } from "@nox/ui/Icon";
import { keyComboToLabel } from "@nox/core/commands";
import { Kbd } from "@nox/ui/Kbd";
import { useSidebar } from "../state";
import { dropLine, row, rowIcon, rowLabel } from "./styles";

import { tabMime } from "@nox/ui/dragMime";
import { useServices } from "@nox/core/extensions";

const titleInput =
  "mx-1 my-[3px] min-w-0 flex-1 resize-none overflow-hidden rounded-sm bg-surface px-2 py-[5px] leading-[1.3] font-medium text-surface-fg shadow-[0_0_0_1.5px_var(--accent),0_0_0_4px_var(--accent-soft)]";

const tabRow = cn(
  row,
  "cursor-default gap-0 px-0 select-none data-dragging:opacity-45",
  dropLine,
  "data-insert:after:inset-x-2 data-insert:after:h-0.5 data-insert:after:rounded-[2px] data-[insert=after]:after:-bottom-[1.5px] data-[insert=before]:after:-top-[1.5px] group-data-collapsed/sidebar:data-insert:after:inset-x-1.5",
);

/** Inline title editor: Enter or blur saves, Escape cancels. */
export function TitleInput(props: {
  title: string;
  onDone: (title: string | null) => void;
  class?: string;
}) {
  const [value, setValue] = createSignal(props.title);
  let done = false;
  let element!: HTMLTextAreaElement;

  // Grow to fit the whole title instead of scrolling it sideways.
  const grow = () => {
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  };
  const finish = (next: string | null) => {
    if (done) return;
    done = true;
    const trimmed = next?.trim();
    props.onDone(trimmed && trimmed !== props.title ? trimmed : null);
  };

  onSettled(() => {
    element.focus();
    element.select();
    grow();
  });

  return (
    <textarea
      ref={element}
      class={cn(titleInput, props.class)}
      aria-label="Note title"
      rows={1}
      value={value()}
      onInput={(event) => {
        const next = event.currentTarget.value.replace(/\n/g, "");
        if (next !== event.currentTarget.value) event.currentTarget.value = next;
        setValue(next);
        grow();
      }}
      onBlur={() => finish(value())}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          event.preventDefault();
          finish(value());
        }
        if (event.key === "Escape") {
          event.preventDefault();
          finish(null);
        }
      }}
    />
  );
}

/**
 * An open or pinned note in a space page. Drag to reorder, drag into the
 * pinned area to pin, onto a tag or synced section to tag or upload.
 */
export function TabRow(props: {
  id: string;
  /** Ids in the list this row belongs to, for reordering. */
  siblings: readonly string[];
  index: number;
  pinned?: boolean;
  preview?: boolean;
  selected: boolean;
}) {
  const { notes, spaces } = useServices();
  const state = useSidebar();
  const tab = () => spaces.tabOf(props.id);
  const title = () => tab()?.title ?? "";
  const shortcut = () =>
    props.pinned
      ? null
      : props.index < 8
        ? props.index + 1
        : props.index === props.siblings.length - 1
          ? 9
          : null;
  const renaming = () => state.renamingId() === props.id;
  const draggable = () => !renaming();
  const sameList = (dragged: string | null) =>
    !!dragged && dragged !== props.id && props.siblings.includes(dragged);

  const afterMidpoint = (event: DragEvent) => {
    const { top, height } = (
      event.currentTarget as HTMLElement
    ).getBoundingClientRect();
    return event.clientY >= top + height / 2;
  };
  const reorderBlocked = (dragged: string | null) =>
    props.preview || dragged === spaces.previewKey();

  return (
    <Show when={tab()}>
      {(current) => (
        <div
          class={tabRow}
          data-sidebar-note={props.id}
          data-active={props.selected ? "" : undefined}
          data-preview={props.preview ? "" : undefined}
          data-pinned={props.pinned ? "" : undefined}
          data-dragging={state.draggedTab() === props.id ? "" : undefined}
          data-insert={
            state.dropTarget() === `before:${props.id}`
              ? "before"
              : state.dropTarget() === `after:${props.id}`
                ? "after"
                : undefined
          }
          draggable={draggable() ? "true" : "false"}
          onDragStart={(event) => {
            const ref = parseTabKey(props.id);
            if (ref?.type === "note") event.dataTransfer?.setData(tabMime, ref.id);
            if (event.dataTransfer) event.dataTransfer.effectAllowed = "copyMove";
            state.setDraggedTab(props.id);
          }}
          onDragEnd={() => state.endDrag()}
          onDragOver={(event) => {
            const dragged = state.draggedTab();
            if (!sameList(dragged) || reorderBlocked(dragged)) return;
            event.preventDefault();
            event.stopPropagation();
            if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
            state.setDropTarget(
              `${afterMidpoint(event) ? "after" : "before"}:${props.id}`,
            );
          }}
          onDragLeave={(event) => state.leaveDropTarget(event)}
          onDrop={(event) => {
            const dragged = state.draggedTab();
            if (!dragged || !sameList(dragged) || reorderBlocked(dragged)) return;
            event.preventDefault();
            event.stopPropagation();
            spaces.move(dragged, props.id, afterMidpoint(event));
            state.endDrag();
          }}
        >
          <Show
            when={!renaming()}
            fallback={
              <TitleInput
                title={current().title}
                onDone={(next) => {
                  state.setRenamingId(null);
                  const ref = parseTabKey(props.id);
                  if (next !== null && ref?.type === "note") notes.rename(ref.id, next);
                }}
              />
            }
          >
            <button
              type="button"
              class="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-md pr-1 pl-3 text-left [transition:padding_var(--sidebar-motion),gap_var(--sidebar-motion)] group-data-collapsed/sidebar:gap-0 group-data-collapsed/sidebar:pr-0 group-data-collapsed/sidebar:pl-[calc(50%_-_7.5px)]"
              aria-label={title()}
              aria-current={props.selected ? "page" : undefined}
              aria-keyshortcuts={
                props.preview ? undefined : "Alt+ArrowUp Alt+ArrowDown"
              }
              title={`${title()}${
                shortcut() ? ` (${keyComboToLabel(`Mod+${shortcut()}`)})` : ""
              }${props.preview ? " · Preview" : ""}`}
              onClick={() => {
                const ref = parseTabKey(props.id);
                if (ref) spaces.open(ref);
              }}
              onAuxClick={(event) => {
                // Middle-click closes an open tab (the rail has no close button).
                if (event.button === 1 && !props.pinned) {
                  event.preventDefault();
                  spaces.close(props.id);
                }
              }}
              onDblClick={() => {
                spaces.keep(props.id);
                if (parseTabKey(props.id)?.type === "note")
                  state.setRenamingId(props.id);
              }}
              onKeyDown={(event) => {
                if (
                  !event.altKey ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  (event.key !== "ArrowUp" && event.key !== "ArrowDown")
                )
                  return;
                const after = event.key === "ArrowDown";
                const neighbor = props.siblings[props.index + (after ? 1 : -1)];
                if (neighbor && !props.preview && neighbor !== spaces.previewKey()) {
                  event.preventDefault();
                  spaces.move(props.id, neighbor, after);
                  // The row is re-created in its new place; keep keyboard focus.
                  const id = props.id;
                  requestAnimationFrame(() =>
                    document
                      .querySelector<HTMLElement>(
                        `[data-sidebar-note="${CSS.escape(id)}"] > button`,
                      )
                      ?.focus(),
                  );
                }
              }}
            >
              <Icon icon={current().icon} size={16} class={rowIcon} />
              <span class={`${rowLabel} group-data-preview/row:italic`}>{title()}</span>
            </button>
            <Show when={shortcut()}>
              <Kbd class="mr-1.5 hidden flex-none group-focus-within/row:inline-flex group-hover/row:inline-flex group-data-collapsed/sidebar:hidden! group-data-meta/sidebar:inline-flex">
                {keyComboToLabel(`Mod+${shortcut()}`)}
              </Kbd>
            </Show>
            <Show when={!props.pinned}>
              <button
                type="button"
                class="mr-1.5 hidden size-[22px] flex-none place-items-center rounded-[7px] text-fg-muted! transition-[background-color,color] duration-120 group-focus-within/row:grid group-hover/row:grid group-data-collapsed/sidebar:hidden! group-data-meta/sidebar:hidden hover:bg-hover hover:text-fg!"
                aria-label={`Close ${title()}`}
                title={`Close ${title()}`}
                onClick={() => spaces.close(props.id)}
              >
                <Icon icon={X} size={13} />
              </button>
            </Show>
          </Show>
        </div>
      )}
    </Show>
  );
}
