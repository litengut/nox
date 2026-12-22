/** @jsxImportSource @solidjs/web */
import {
  Palette,
  FileText,
  Folder,
  Loader,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  Show,
  Switch,
} from "solid-js";
import { noteTab, parseTabKey, spaceTabKeys } from "@nox/core/spaces";
import { foldersOf } from "@nox/query/savedQueries";
import {
  customThemeFromLook,
  libraryThemeId,
  resolveSpaceTheme,
  spaceThemes,
} from "../themes";
import { spaceTint } from "../tint";
import { settingsSections } from "@nox/core/settingsSections";
import { rankSearchItems, searchTerms } from "@nox/query/fuzzySearch";
import { indexStatus, needsIndex } from "@nox/query/aiIndex";
import { noteTitle, specOf, type Note } from "@nox/core/notes";
import { Button } from "@nox/ui/Button";
import { cn } from "@nox/ui/cn";
import { Icon } from "@nox/ui/Icon";
import { spin } from "@nox/ui/styles";
import { relativeTime } from "@nox/ui/time";
import { spaceIconNode } from "../model";
import { PropertySettings } from "@nox/properties/PropertySettings";
import {
  groupByRelativeDate,
  lastActivityAt,
  sortByProperty,
} from "@nox/query/sorting";
import { RailIcon, railIcon } from "./RailIcon";
import { ShortcutsPanel } from "./ShortcutsPanel";
import {
  dropLine,
  fieldEdge,
  filterPill,
  hint,
  noteRow,
  noteRowIcon,
  row,
  rowLabel,
} from "./styles";

/*
 * The drawer keeps its `library-drawer` class: shell.css and Sidebar.tsx find
 * it by that name while a swipe drags it along. Like the sidebar, its pressed
 * and selected controls use the sidebar's active pill.
 */
const drawer =
  "library-drawer pointer-events-none fixed inset-y-0 left-0 z-20 flex w-(--library-wide-w) flex-col overflow-hidden text-fg opacity-0 will-change-[opacity,transform,clip-path] contain-strict [--active-shadow:var(--row-active-shadow)] [--active:var(--row-active)] [--library-rail-w:85px] [clip-path:inset(0_calc(var(--library-wide-w)_-_var(--library-target-w))_0_0)] [transform:translate3d(calc(-1_*_var(--library-target-w)),0,0)] [transition:transform_360ms_var(--ease-out),clip-path_360ms_var(--ease-out),opacity_200ms_var(--ease-out)] data-open:pointer-events-auto data-open:opacity-100 data-open:[transform:translate3d(0,0,0)]";

const railItem =
  "group/rail flex flex-col items-center justify-center gap-1 rounded-md px-1 py-2.5 text-[11px]! font-semibold! text-fg-muted! transition-[background-color,color,box-shadow] duration-140 hover:bg-hover hover:text-fg! data-active:bg-active data-active:text-fg! data-active:shadow-active";

/** A space's frosted card, tinted by its own theme (`--card-h`, `--card-c`). */
const spaceCard = [
  "relative flex h-[min(100%,640px)] flex-[0_0_224px] cursor-default flex-col rounded-lg bg-[color-mix(in_oklch,oklch(0.5_calc(var(--card-c)_*_0.8)_var(--card-h))_10%,color-mix(in_oklch,var(--win-2)_82%,oklch(0_0_0_/_22%)))] px-3.5 pt-4 pb-3 transition-[translate,box-shadow] duration-180 ease-out",
  "shadow-[inset_0_0_0_0.5px_var(--field-edge),0_14px_34px_-16px_oklch(0_0_0_/_40%)] hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_0.5px_color-mix(in_oklch,var(--fg)_18%,transparent),0_18px_40px_-14px_oklch(0_0_0_/_50%)]",
  "data-active:shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--fg)_30%,transparent),0_18px_40px_-14px_oklch(0_0_0_/_50%)] data-dragging:opacity-45 data-tab-drop:shadow-[inset_0_0_0_2px_var(--accent),0_0_0_3px_var(--accent-soft),0_18px_40px_-14px_oklch(0_0_0_/_50%)]",
  dropLine,
  "data-insert:after:inset-y-3 data-insert:after:w-[3px] data-insert:after:rounded-[3px] data-[insert=after]:after:-right-2.5 data-[insert=before]:after:-left-2.5",
].join(" ");

const spaceCardRow = [
  "relative flex w-full cursor-grab items-center gap-[9px] rounded-[10px] px-2 py-[7px] text-left text-[12.5px]! text-fg-muted! transition-[background-color,color,opacity] duration-120 hover:bg-hover hover:text-fg! active:cursor-grabbing data-active:bg-active data-active:text-fg! data-dragging:opacity-35",
  dropLine,
  "data-insert:after:inset-x-1.5 data-insert:after:h-0.5 data-insert:after:rounded-[2px] data-[insert=after]:after:-bottom-px data-[insert=before]:after:-top-px",
].join(" ");

const activityCard =
  "flex flex-col rounded-md bg-(--panel) px-3.5 py-3 shadow-[inset_0_0_0_0.5px_var(--panel-edge)] data-error:shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--danger)_40%,transparent)]";
const pillToggle =
  "h-[26px] rounded-full bg-field px-2.5 text-[11.5px]! font-medium! text-fg-muted! transition-[background-color,color] duration-120 data-on:bg-accent-soft data-on:text-accent!";

/** The Recent and Properties sections: a search field above a list. */
const panel =
  "mx-auto flex min-h-0 w-full max-w-[680px] flex-1 flex-col gap-3 pt-2.5";
const search = `${fieldEdge} flex h-[34px] flex-none items-center gap-1.5 rounded-[11px] bg-field px-[11px] focus-within:bg-active focus-within:shadow-[var(--active-shadow),0_0_0_2px_var(--accent-soft)]`;
import { useServices } from "@nox/core/extensions";

export type LibrarySection =
  | "spaces"
  | "recent"
  | "tags"
  | "activity"
  | "shortcuts"
  | "settings";
type ActivityFilter = "all" | "chat" | "index" | "errors";

/** Most notes the Recent list shows. */
const RECENT_LIMIT = 80;

function formatDuration(ms: number) {
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  return sec < 10 ? `${sec.toFixed(1)}s` : `${Math.round(sec)}s`;
}

function formatTokens(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

/**
 * Zen-inspired leftmost Library drawer:
 * - Left icon rail (`Spaces`, `Recent`, `Tags`, `Activity`, `Shortcuts`, `Settings`)
 * - In `Spaces`, `Tags`, `Activity`, and `Shortcuts` (and narrower in `Recent`), expands over the
 *   window (with the content card peeking on the right edge, like Zen Browser)
 * - In `Settings`, stays docked with a Settings categories sidebar next to the
 *   rail while opening each selected section in the main big view.
 */
export function LibraryPage(props: {
  current: boolean;
  peeking: boolean;
  onSelectSpace: (id: string) => void;
  onCreateSpace: () => void;
  onReturnToSpace: () => void;
  onSwipeWheel: (event: WheelEvent) => void;
}) {
  const services = useServices();
  const [section, setSection] = createSignal<LibrarySection>("spaces");
  const [query, setQuery] = createSignal("");
  const [activityFilter, setActivityFilter] = createSignal<ActivityFilter>("all");
  const [draggedTab, setDraggedTab] = createSignal<{
    spaceId: string;
    noteId: string;
    pinned: boolean;
  } | null>(null);
  const [tabDrop, setTabDrop] = createSignal<{
    spaceId: string;
    noteId: string;
    after: boolean;
  } | null>(null);
  const [cardTabDrop, setCardTabDrop] = createSignal<string | null>(null);
  const [draggedSpaceId, setDraggedSpaceId] = createSignal<string | null>(null);
  const [spaceDrop, setSpaceDrop] = createSignal<{
    spaceId: string;
    after: boolean;
  } | null>(null);

  const clearDrag = () => {
    setDraggedTab(null);
    setTabDrop(null);
    setCardTabDrop(null);
    setDraggedSpaceId(null);
    setSpaceDrop(null);
  };
  const afterMidY = (event: DragEvent) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return event.clientY > rect.top + rect.height / 2;
  };
  const afterMidX = (event: DragEvent) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return event.clientX > rect.left + rect.width / 2;
  };
  const visible = () => props.current || props.peeking;
  let drawerEl!: HTMLElement;

  // Keep .shell's target library size in sync so 1:1 finger swipes slide the
  // content card toward the exact width of the active section.
  createEffect(
    () => section(),
    (sec) => {
      const shell = drawerEl?.closest<HTMLElement>(".shell");
      if (!shell) return;
      shell.dataset.librarySize =
        sec === "spaces" ||
        sec === "activity" ||
        sec === "tags" ||
        sec === "shortcuts"
          ? "wide"
          : "compact";
    },
  );

  // Keep App's libraryMode in sync with whether this drawer is open and
  // whether it is in compact (Recent), wide (Spaces/Tags/Activity), or
  // docked Settings-sidebar mode.
  createEffect(
    () => ({ open: props.current, sec: section() }),
    ({ open, sec }) => {
      if (!open) {
        if (services.sidebar.libraryMode() === "settings" && services.ui.settingsOpen()) {
          services.ui.closeSettings();
        }
        services.sidebar.setLibraryMode("closed");
        return;
      }
      if (sec === "settings") {
        services.sidebar.setLibraryMode("settings");
        if (!services.ui.settingsOpen()) services.ui.openSettings(services.ui.settingsSection());
      } else {
        if (services.ui.settingsOpen()) services.ui.closeSettings();
        services.sidebar.setLibraryMode(
          sec === "spaces" ||
            sec === "activity" ||
            sec === "tags" ||
            sec === "shortcuts"
            ? "wide"
            : "compact",
        );
      }
    },
  );

  // Settings opened from anywhere (⌘, the palette, a menu) shows the
  // Settings list in this drawer; Sidebar slides the drawer open.
  createEffect(
    () => services.ui.settingsOpen(),
    (open) => {
      if (open && section() !== "settings") {
        setSection("settings");
        setQuery("");
      }
    },
  );

  const terms = createMemo(() => searchTerms(query()));

  const recentGroups = createMemo(() => {
    if (!visible() || section() !== "recent") return [];
    services.notes.today(); // Regroup at local midnight even if the drawer stays open.
    const opened = services.notes.lastOpened();
    const activity = (note: Note) => lastActivityAt(note, opened);
    const sorted = sortByProperty(services.notes.all(), activity);
    const list = terms().length
      ? rankSearchItems(sorted, terms(), noteTitle)
      : sorted;
    return groupByRelativeDate(list.slice(0, RECENT_LIMIT), activity);
  });

  const activityStats = createMemo(() => {
    if (!visible() || section() !== "activity") {
      return { indexed: 0, total: 0, pending: 0, chats: 0, tokens: 0, actions: 0 };
    }
    const notes = services.notes.all();
    const log = services.aiIndex.indexLog();
    let indexed = 0;
    let pending = 0;
    for (const note of notes) {
      if (indexStatus(note) === "indexed") indexed++;
      if (needsIndex(note)) pending++;
    }
    let chats = 0;
    let tokens = 0;
    let actions = 0;
    for (const entry of log) {
      if (entry.kind === "chat") chats++;
      tokens += entry.tokens ?? 0;
      actions += entry.actions ?? 0;
    }
    return { indexed, total: notes.length, pending, chats, tokens, actions };
  });

  const filteredActivity = createMemo(() => {
    if (!visible() || section() !== "activity") return [];
    const f = activityFilter();
    return services.aiIndex.indexLog().filter((entry) => {
      if (f === "all") return true;
      if (f === "errors") return !!entry.error || !!entry.stopped;
      if (f === "chat") return entry.kind === "chat";
      return entry.kind !== "chat";
    });
  });

  // Zoom the clicked space card into the sidebar's slot so leaving the
  // Library reads as "entering" that space. A detached clone does the flight
  // because the drawer itself clips its content and fades out underneath it.
  const flyCardToSidebar = (card: HTMLElement) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The drawer is portalled outside .shell, so look the sidebar up globally.
    const sidebar = document.querySelector<HTMLElement>(".shell .sidebar");
    const from = card.getBoundingClientRect();
    const toW = sidebar?.offsetWidth ?? 0;
    const toH = sidebar?.offsetHeight ?? window.innerHeight;
    if (!toW || !from.width) return;

    const ghost = card.cloneNode(true) as HTMLElement;
    ghost.removeAttribute("data-dragging");
    ghost.removeAttribute("data-tab-drop");
    ghost.removeAttribute("data-insert");
    ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, {
      position: "fixed",
      zIndex: "40",
      margin: "0",
      left: "0",
      top: "0",
      width: `${from.width}px`,
      height: `${from.height}px`,
      pointerEvents: "none",
      transformOrigin: "0 0",
      transition: "none",
      overflow: "hidden",
    });
    document.body.appendChild(ghost);
    card.style.visibility = "hidden";

    const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
    const flight = ghost.animate(
      [
        {
          transform: `translate(${from.left}px, ${from.top}px)`,
          width: `${from.width}px`,
          height: `${from.height}px`,
          borderRadius: "16px",
          opacity: 1,
        },
        {
          transform: "translate(0px, 0px)",
          width: `${toW}px`,
          height: `${toH}px`,
          borderRadius: "0px",
          opacity: 1,
          offset: 0.7,
        },
        {
          transform: "translate(0px, 0px)",
          width: `${toW}px`,
          height: `${toH}px`,
          borderRadius: "0px",
          opacity: 0,
        },
      ],
      { duration: 420, easing, fill: "forwards" },
    );
    const cleanup = () => {
      ghost.remove();
      card.style.visibility = "";
    };
    flight.onfinish = cleanup;
    flight.oncancel = cleanup;
  };

  const openNoteAndReturn = (spaceId: string | null, noteId: string) => {
    if (spaceId && spaceId !== services.spaces.active().id) {
      services.spaces.switchTo(spaceId);
    }
    services.spaces.open({ type: "note", id: noteId });
    props.onReturnToSpace();
  };

  function onDrawerWheel(event: WheelEvent) {
    // Let the Spaces board scroll sideways first when it overflows.
    const board = (event.target as Element | null)?.closest<HTMLElement>(
      "[data-spaces-board]",
    );
    if (
      board &&
      board.scrollWidth > board.clientWidth + 2 &&
      board.scrollLeft < board.scrollWidth - board.clientWidth - 2
    ) {
      return;
    }
    props.onSwipeWheel(event);
  }

  // Render the Library drawer as a fixed GPU-composited layer outside the
  // scroll-snap viewport so opening/closing animates pure `transform` + `opacity`
  // with zero `width` layout thrash or ResizeObserver churn.
  return (
    <section
      ref={drawerEl}
      class={drawer}
      data-open={props.current ? "" : undefined}
      aria-label="Library"
      aria-hidden={props.current ? undefined : "true"}
      inert={!props.current}
      onWheel={onDrawerWheel}
    >
      <div class="flex h-full min-h-0 flex-1">
        <nav class="flex w-(--library-rail-w) flex-none flex-col justify-between border-r border-separator px-2 pt-titlebar pb-3" aria-label="Library sections">
          <div class="flex flex-col gap-1.5">
            <button
              type="button"
              class={railItem}
              data-active={section() === "spaces" ? "" : undefined}
              onClick={() => {
                setSection("spaces");
                setQuery("");
              }}
            >
              <RailIcon name="spaces" />
              <span>Spaces</span>
            </button>
            <button
              type="button"
              class={railItem}
              data-active={section() === "recent" ? "" : undefined}
              onClick={() => {
                setSection("recent");
                setQuery("");
              }}
            >
              <RailIcon name="recent" />
              <span>Recent</span>
            </button>
            <button
              type="button"
              class={railItem}
              data-active={section() === "tags" ? "" : undefined}
              onClick={() => {
                setSection("tags");
                setQuery("");
              }}
            >
              <RailIcon name="tags" />
              <span>Properties</span>
            </button>
            <button
              type="button"
              class={railItem}
              data-active={section() === "activity" ? "" : undefined}
              onClick={() => {
                setSection("activity");
                setQuery("");
              }}
            >
              <Show
                when={services.aiIndex.indexing() || services.chat.runningChat()}
                fallback={<RailIcon name="activity" />}
              >
                <Icon icon={Loader} size={22} class={cn(railIcon, spin)} />
              </Show>
              <span>Activity</span>
            </button>
            <button
              type="button"
              class={railItem}
              data-active={section() === "shortcuts" ? "" : undefined}
              onClick={() => {
                setSection("shortcuts");
                setQuery("");
              }}
            >
              <RailIcon name="shortcuts" />
              <span>Shortcuts</span>
            </button>
            <button
              type="button"
              class={railItem}
              data-active={section() === "settings" ? "" : undefined}
              onClick={() => {
                setSection("settings");
                services.ui.openSettings(services.ui.settingsSection());
              }}
            >
              <RailIcon name="settings" />
              <span>Settings</span>
            </button>
          </div>

          <div class="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Edit Library theme"
              title="Edit Library theme"
              onClick={() =>
                services.sidebar.editingThemeSpaceId()
                  ? services.sidebar.closeThemeEditor()
                  : services.sidebar.openThemeEditor(libraryThemeId)
              }
            >
              <Icon icon={Palette} size={15} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="New space"
              title="New space"
              onClick={() => {
                if (services.ui.settingsOpen()) services.ui.closeSettings();
                props.onCreateSpace();
              }}
            >
              <Icon icon={Plus} size={15} />
            </Button>
          </div>
        </nav>

        <div
          class={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col *:animate-fade-in-fast",
            section() === "settings" || section() === "recent"
              ? "max-w-[calc(var(--library-compact-w)-var(--library-rail-w))] px-3 pt-titlebar pb-3"
              : "py-[18px] pr-5 pl-[18px]",
          )}
        >
          <Switch>
            {/* ------------------------------ SPACES (Zen frosted cards) */}
            <Match when={section() === "spaces"}>
              <div
                data-spaces-board=""
                class="scroll-on-move flex min-h-0 flex-1 items-center gap-4 overflow-x-auto overflow-y-hidden py-2.5 pr-4 pl-2"
              >
                <For each={services.spaces.state().spaces} keyed={(space) => space.id}>
                  {(space) => {
                    const theme = () => ({
                      label: customThemeFromLook(space().look)
                        ? "Custom"
                        : spaceThemes[resolveSpaceTheme(space().look.theme)].label,
                      ...spaceTint(space()),
                    });
                    const noteFromKey = (key: string): Note[] => {
                      const ref = parseTabKey(key);
                      const note =
                        ref?.type === "note" ? services.notes.byId().get(ref.id) : undefined;
                      return note ? [note] : [];
                    };
                    const pinnedNotes = () => space().pinned.flatMap(noteFromKey);
                    const openNotes = () => spaceTabKeys(space()).flatMap(noteFromKey);
                    const isCurrentSpace = () =>
                      space().id === services.spaces.active().id;
                    const renderTabRow = (
                      note: () => Note,
                      pinned: boolean,
                    ) => {
                      const isDragging = () =>
                        draggedTab()?.spaceId === space().id &&
                        draggedTab()?.noteId === note().id;
                      const dropSide = () => {
                        const d = tabDrop();
                        if (
                          !d ||
                          d.spaceId !== space().id ||
                          d.noteId !== note().id
                        )
                          return undefined;
                        return d.after ? "after" : "before";
                      };
                      const canDropHere = () => {
                        const drag = draggedTab();
                        if (!drag) return false;
                        if (drag.spaceId === space().id) {
                          return drag.pinned === pinned && drag.noteId !== note().id;
                        }
                        return !pinned;
                      };
                      return (
                        <button
                          type="button"
                          class={spaceCardRow}
                          draggable="true"
                          data-active={
                            space().active === noteTab(note().id) ? "" : undefined
                          }
                          data-dragging={isDragging() ? "" : undefined}
                          data-insert={dropSide()}
                          onDragStart={(event) => {
                            event.stopPropagation();
                            setDraggedSpaceId(null);
                            setSpaceDrop(null);
                            setDraggedTab({
                              spaceId: space().id,
                              noteId: note().id,
                              pinned,
                            });
                            if (event.dataTransfer) {
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData("text/plain", note().id);
                            }
                          }}
                          onDragOver={(event) => {
                            if (!canDropHere()) return;
                            event.preventDefault();
                            event.stopPropagation();
                            if (event.dataTransfer)
                              event.dataTransfer.dropEffect = "move";
                            setCardTabDrop(null);
                            setTabDrop({
                              spaceId: space().id,
                              noteId: note().id,
                              after: afterMidY(event),
                            });
                          }}
                          onDragLeave={() => {
                            const d = tabDrop();
                            if (
                              d?.spaceId === space().id &&
                              d?.noteId === note().id
                            ) {
                              setTabDrop(null);
                            }
                          }}
                          onDrop={(event) => {
                            const drag = draggedTab();
                            if (!drag || !canDropHere()) return;
                            event.preventDefault();
                            event.stopPropagation();
                            const after = afterMidY(event);
                            if (drag.spaceId === space().id) {
                              services.spaces.move(
                                noteTab(drag.noteId),
                                noteTab(note().id),
                                after,
                                space().id,
                              );
                            } else {
                              services.spaces.moveBetweenSpaces(
                                noteTab(drag.noteId),
                                drag.spaceId,
                                space().id,
                                noteTab(note().id),
                                after,
                              );
                            }
                            clearDrag();
                          }}
                          onDragEnd={clearDrag}
                          onClick={(event) => {
                            event.stopPropagation();
                            const card =
                              event.currentTarget.closest("article");
                            if (card) flyCardToSidebar(card);
                            openNoteAndReturn(space().id, note().id);
                          }}
                        >
                          <Icon
                            icon={specOf(note())?.icon ?? FileText}
                            size={14}
                          />
                          <span class="min-w-0 flex-1 truncate">
                            {noteTitle(note()) || "Untitled"}
                          </span>
                        </button>
                      );
                    };
                    return (
                      <article
                        class={spaceCard}
                        draggable={services.spaces.state().spaces.length > 1 ? "true" : "false"}
                        data-active={isCurrentSpace() ? "" : undefined}
                        data-dragging={
                          draggedSpaceId() === space().id ? "" : undefined
                        }
                        data-tab-drop={
                          cardTabDrop() === space().id ? "" : undefined
                        }
                        data-insert={
                          spaceDrop()?.spaceId === space().id
                            ? spaceDrop()!.after
                              ? "after"
                              : "before"
                            : undefined
                        }
                        style={`--card-h:${theme().h};--card-c:${theme().c}`}
                        onDragStart={(event) => {
                          if (draggedTab()) return;
                          setDraggedSpaceId(space().id);
                          if (event.dataTransfer) {
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", space().id);
                          }
                        }}
                        onDragOver={(event) => {
                          const tab = draggedTab();
                          if (tab && tab.spaceId !== space().id) {
                            event.preventDefault();
                            if (event.dataTransfer)
                              event.dataTransfer.dropEffect = "move";
                            setCardTabDrop(space().id);
                            return;
                          }
                          const movingSpace = draggedSpaceId();
                          if (movingSpace && movingSpace !== space().id) {
                            event.preventDefault();
                            if (event.dataTransfer)
                              event.dataTransfer.dropEffect = "move";
                            setSpaceDrop({
                              spaceId: space().id,
                              after: afterMidX(event),
                            });
                          }
                        }}
                        onDragLeave={(event) => {
                          if (
                            event.currentTarget.contains(
                              event.relatedTarget as Node | null,
                            )
                          )
                            return;
                          if (cardTabDrop() === space().id) setCardTabDrop(null);
                          if (spaceDrop()?.spaceId === space().id)
                            setSpaceDrop(null);
                        }}
                        onDrop={(event) => {
                          const tab = draggedTab();
                          if (tab && tab.spaceId !== space().id) {
                            event.preventDefault();
                            services.spaces.moveBetweenSpaces(
                              noteTab(tab.noteId),
                              tab.spaceId,
                              space().id,
                            );
                            clearDrag();
                            return;
                          }
                          const movingSpace = draggedSpaceId();
                          if (movingSpace && movingSpace !== space().id) {
                            event.preventDefault();
                            services.spaces.moveSpace(
                              movingSpace,
                              space().id,
                              afterMidX(event),
                            );
                            clearDrag();
                          }
                        }}
                        onDragEnd={clearDrag}
                        onClick={(event) => {
                          flyCardToSidebar(event.currentTarget);
                          props.onSelectSpace(space().id);
                        }}
                      >
                        <header class="flex items-center justify-between gap-2 px-1 pb-3">
                          <div class="flex min-w-0 items-center gap-2">
                            <Icon
                              icon={spaceIconNode(space().icon)}
                              size={15}
                            />
                            <h3 class="truncate text-[13.5px] font-semibold">{space().name}</h3>
                          </div>
                          <span class="flex-none text-[11px] text-fg-faint">
                            {theme().label}
                          </span>
                        </header>

                        <div class="scroll-on-move flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
                          <For
                            each={foldersOf(space())}
                            keyed={(q) => q.expression}
                          >
                            {(q) => (
                              <div class="flex items-center gap-2 px-2 py-1.5 text-[12.5px] font-semibold text-fg">
                                <Icon icon={Folder} size={14} />
                                <span>{q().name}</span>
                              </div>
                            )}
                          </For>

                          <For each={pinnedNotes()} keyed={(n) => n.id}>
                            {(note) => renderTabRow(note, true)}
                          </For>

                          <Show
                            when={
                              (pinnedNotes().length > 0 ||
                                foldersOf(space()).length > 0) &&
                              openNotes().length > 0
                            }
                          >
                            <div class="mx-2 my-1.5 h-px bg-separator" />
                          </Show>

                          <For each={openNotes()} keyed={(n) => n.id}>
                            {(note) => renderTabRow(note, false)}
                          </For>

                          <Show
                            when={
                              !pinnedNotes().length &&
                              !openNotes().length &&
                              !foldersOf(space()).length
                            }
                          >
                            <p class="mx-2 my-4 text-[12px] text-fg-faint">
                              No open tabs in this space yet.
                            </p>
                          </Show>
                        </div>

                        <footer class="flex items-center justify-between border-t border-[color-mix(in_oklch,var(--fg)_7%,transparent)] px-1 pt-2.5">
                          <span class="text-[11px] text-fg-faint">
                            {openNotes().length + pinnedNotes().length}{" "}
                            {openNotes().length + pinnedNotes().length === 1
                              ? "tab"
                              : "tabs"}
                          </span>
                          <Show when={services.spaces.state().spaces.length > 1}>
                            <button
                              type="button"
                              class="grid size-6 place-items-center rounded-[7px] text-fg-faint! hover:bg-danger-soft hover:text-danger!"
                              aria-label={`Delete ${space().name}`}
                              title="Delete space"
                              onClick={(event) => {
                                event.stopPropagation();
                                services.spaces.remove(space().id);
                              }}
                            >
                              <Icon icon={Trash2} size={13} />
                            </button>
                          </Show>
                        </footer>
                      </article>
                    );
                  }}
                </For>

                <button
                  type="button"
                  class="grid size-9 flex-none place-items-center rounded-full bg-active text-fg! shadow-active [transition:scale_160ms_var(--ease-spring),background-color_140ms] hover:scale-108 hover:bg-accent hover:text-accent-fg!"
                  aria-label="Create a new space"
                  title="Create a new space"
                  onClick={() => props.onCreateSpace()}
                >
                  <Icon icon={Plus} size={18} />
                </button>
              </div>
            </Match>

            {/* ------------------------------ SETTINGS (sidebar next to rail) */}
            <Match when={section() === "settings"}>
              <div class="flex min-h-0 flex-1 flex-col gap-2.5">
                <header class="px-1.5">
                  <h2 class="text-[14px] font-[650]">Settings</h2>
                  <p class="mt-0.5 text-[11.5px] text-fg-faint">Pick a section to change it.</p>
                </header>
                <div class="scroll-on-move flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
                  <For each={settingsSections()}>
                    {(entry) => {
                      const active = () =>
                        services.ui.settingsOpen() && services.ui.settingsSection() === entry.id;
                      const icon = () =>
                        entry.id === "appearance" && services.ui.appearance() === "dark"
                          ? Moon
                          : entry.icon;
                      return (
                        <button
                          type="button"
                          class="group/item flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-fg! transition-[background-color,box-shadow] duration-120 hover:bg-hover data-active:bg-active data-active:shadow-active"
                          data-active={active() ? "" : undefined}
                          onClick={() => services.ui.openSettings(entry.id)}
                        >
                          <span class={cn(fieldEdge, "grid size-[30px] flex-none place-items-center rounded-[9px] bg-field text-fg-muted group-data-active/item:bg-field-hover group-data-active/item:text-fg")}>
                            <Icon icon={icon()} size={15} />
                          </span>
                          <span class="flex min-w-0 flex-1 flex-col">
                            <span class="text-[12.5px] font-[550]">
                              {entry.label}
                            </span>
                            <span class="text-[11px] text-fg-faint">
                              {entry.hint}
                            </span>
                          </span>
                        </button>
                      );
                    }}
                  </For>
                </div>
              </div>
            </Match>

            {/* ------------------------------ ACTIVITY (Zen AI Pulse hub) */}
            <Match when={section() === "activity"}>
              <div class="scroll-on-move mx-auto flex min-h-0 w-full max-w-[820px] flex-1 flex-col gap-4 overflow-y-auto px-1 pt-3 pb-5">
                <header class="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-(--panel) px-[18px] py-4 shadow-[inset_0_0_0_1px_var(--panel-edge)]">
                  <div class="flex items-center gap-3">
                    <span
                      class="grid size-[38px] place-items-center rounded-md bg-accent-soft text-accent shadow-[0_0_24px_-4px_var(--accent-soft)] data-busy:bg-accent data-busy:text-accent-fg"
                      data-busy={
                        services.aiIndex.indexing() || services.chat.runningChat() ? "" : undefined
                      }
                    >
                      <Icon
                        icon={
                          services.aiIndex.indexing() || services.chat.runningChat()
                            ? Loader
                            : Sparkles
                        }
                        size={18}
                        class={
                          services.aiIndex.indexing() || services.chat.runningChat()
                            ? spin
                            : undefined
                        }
                      />
                    </span>
                    <div>
                      <h2 class="text-[16px] font-[650]">AI Activity</h2>
                      <p class="mt-0.5 text-[12px] text-fg-muted">
                        {services.aiIndex.indexProgress() ??
                          (services.chat.runningChat()
                            ? "Claude is working…"
                            : activityStats().pending > 0
                              ? `${activityStats().pending} notes ready to index`
                              : "All notes indexed and up to date")}
                      </p>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      class={pillToggle}
                      data-on={services.aiIndex.autoIndex() ? "" : undefined}
                      onClick={() => services.aiIndex.setAutoIndex(!services.aiIndex.autoIndex())}
                    >
                      Auto-index
                    </button>
                    <button
                      type="button"
                      class={pillToggle}
                      data-on={services.aiIndex.autoTag() ? "" : undefined}
                      onClick={() => services.aiIndex.setAutoTag(!services.aiIndex.autoTag())}
                    >
                      Auto-tag
                    </button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={services.aiIndex.indexing() || !services.library.ready()}
                      onClick={() => void services.aiIndex.buildIndex()}
                    >
                      <Icon icon={Sparkles} size={13} />
                      Index now
                    </Button>
                  </div>
                </header>

                <div class="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2.5">
                  <div class={cn(activityCard, "gap-0.5")}>
                    <span class="text-[18px] font-[650] tracking-[-0.02em]">
                      {activityStats().indexed}/{activityStats().total}
                    </span>
                    <span class="text-[11.5px] text-fg-muted">Indexed notes</span>
                  </div>
                  <div class={cn(activityCard, "gap-0.5")}>
                    <span class="text-[18px] font-[650] tracking-[-0.02em]">{activityStats().chats}</span>
                    <span class="text-[11.5px] text-fg-muted">Claude chats</span>
                  </div>
                  <div class={cn(activityCard, "gap-0.5")}>
                    <span class="text-[18px] font-[650] tracking-[-0.02em]">
                      {formatTokens(activityStats().tokens)}
                    </span>
                    <span class="text-[11.5px] text-fg-muted">Tokens used</span>
                  </div>
                  <div class={cn(activityCard, "gap-0.5")}>
                    <span class="text-[18px] font-[650] tracking-[-0.02em]">
                      {activityStats().actions}
                    </span>
                    <span class="text-[11.5px] text-fg-muted">Tool actions</span>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <div class="flex gap-1" role="tablist">
                    {(
                      [
                        ["all", "All"],
                        ["chat", "Chats"],
                        ["index", "Indexing"],
                        ["errors", "Errors"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        type="button"
                        role="tab"
                        class={filterPill}
                        aria-selected={activityFilter() === id ? "true" : "false"}
                        data-active={activityFilter() === id ? "" : undefined}
                        onClick={() => setActivityFilter(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <Show when={services.aiIndex.indexLog().length > 0}>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => services.aiIndex.clearIndexLog()}
                    >
                      Clear log
                    </Button>
                  </Show>
                </div>

                <div class="flex flex-col gap-2">
                  <For each={filteredActivity()} keyed={(entry) => entry.id}>
                    {(entry) => (
                      <article
                        class={cn(activityCard, "gap-2")}
                        data-error={entry().error ? "" : undefined}
                      >
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <span class="inline-flex items-center gap-1.5 text-[12px] font-semibold">
                            <Icon
                              icon={
                                entry().kind === "chat"
                                  ? MessageSquare
                                  : Sparkles
                              }
                              size={13}
                            />
                            {entry().kind === "chat"
                              ? "Claude chat"
                              : entry().auto
                                ? "Auto-index"
                                : "Manual index"}
                          </span>
                          <span class="text-[11px] text-fg-faint">
                            {entry().model} · {formatDuration(entry().durationMs)}
                            {entry().tokens
                              ? ` · ${formatTokens(entry().tokens!)} tok`
                              : ""}
                            {" · "}
                            {relativeTime(entry().at, Date.now())}
                          </span>
                        </div>

                        <Show when={entry().prompt}>
                          <p class="text-[12.5px] text-fg">{entry().prompt}</p>
                        </Show>
                        <Show when={entry().error}>
                          <p class="text-[12px] text-danger">{entry().error}</p>
                        </Show>

                        <Show when={entry().notes.length > 0}>
                          <div class="flex flex-wrap gap-1.5">
                            <For
                              each={entry().notes}
                              keyed={(n) => n.id}
                            >
                              {(item) => (
                                <button
                                  type="button"
                                  class="inline-flex items-center gap-1.5 rounded-sm bg-active px-[9px] py-1 text-[11.5px]! text-fg! hover:bg-accent-soft hover:text-accent!"
                                  onClick={() =>
                                    openNoteAndReturn(null, item().id)
                                  }
                                >
                                  <span>{item().title || "Untitled"}</span>
                                  <Show when={item().added.length > 0}>
                                    <span class="text-[10.5px] text-accent">
                                      +{item().added.join(", ")}
                                    </span>
                                  </Show>
                                </button>
                              )}
                            </For>
                          </div>
                        </Show>
                      </article>
                    )}
                  </For>
                  <Show when={!filteredActivity().length}>
                    <div class="flex flex-col items-center gap-2 px-4 py-9 text-[12.5px] text-fg-faint">
                      <Icon icon={Sparkles} size={20} />
                      <p>No AI activity recorded yet.</p>
                    </div>
                  </Show>
                </div>
              </div>
            </Match>

            {/* ------------------------------ RECENT */}
            <Match when={section() === "recent"}>
              <div class={panel}>
                <div class={search}>
                  <Icon icon={Search} size={14} class="text-fg-faint" />
                  <input
                    type="search"
                    placeholder="Search recent notes…"
                    aria-label="Search recent notes"
                    value={query()}
                    onInput={(event) => setQuery(event.currentTarget.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        // Handled here: don't let the global Escape close
                        // the Library when it only cleared the filter.
                        event.preventDefault();
                        if (query()) setQuery("");
                        else props.onReturnToSpace();
                      }
                    }}
                  />
                </div>
                <div class="scroll-on-move flex min-h-0 flex-1 flex-col gap-px overflow-x-hidden overflow-y-auto pb-2">
                  <For each={recentGroups()} keyed={(g) => g.label}>
                    {(group) => (
                      <div class="mb-2.5 flex flex-col gap-0.5">
                        <h4 class="mx-2.5 my-1 text-[11px] font-semibold text-fg-faint">{group().label}</h4>
                        <For each={group().items} keyed={(note) => note.id}>
                          {(note) => (
                            <button
                              type="button"
                              class={cn(row, noteRow)}
                              data-active={
                                services.spaces.activeKey() === noteTab(note().id) ? "" : undefined
                              }
                              onClick={() => openNoteAndReturn(null, note().id)}
                            >
                              <Icon
                                icon={specOf(note())?.icon ?? FileText}
                                size={14}
                                class={noteRowIcon}
                              />
                              <span class={rowLabel}>
                                {noteTitle(note()) || "Untitled"}
                              </span>
                            </button>
                          )}
                        </For>
                      </div>
                    )}
                  </For>
                  <Show when={!recentGroups().length}>
                    <p class={hint}>No matching notes.</p>
                  </Show>
                </div>
              </div>
            </Match>

            {/* ------------------------------ SHORTCUTS */}
            <Match when={section() === "shortcuts"}>
              <ShortcutsPanel
                query={query()}
                onQueryChange={setQuery}
                onReturnToSpace={props.onReturnToSpace}
              />
            </Match>

            {/* ------------------------------ PROPERTIES (tags inside) */}
            <Match when={section() === "tags"}>
              <div class={panel}>
                <div class={search}>
                  <Icon icon={Search} size={14} class="text-fg-faint" />
                  <input
                    type="search"
                    placeholder="Filter properties and tags…"
                    aria-label="Filter properties and tags"
                    value={query()}
                    onInput={(event) => setQuery(event.currentTarget.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        // Handled here: don't let the global Escape close
                        // the Library when it only cleared the filter.
                        event.preventDefault();
                        if (query()) setQuery("");
                        else props.onReturnToSpace();
                      }
                    }}
                  />
                </div>
                <div class="min-h-0 flex-1 overflow-y-auto pb-3 scroll-on-move">
                  <PropertySettings
                    embedded
                    query={query()}
                    onShowNotes={(filter) => {
                      services.overview.setFilter(filter);
                      services.spaces.open(null);
                      props.onReturnToSpace();
                    }}
                  />
                </div>
              </div>
            </Match>
          </Switch>
        </div>
      </div>
    </section>
  );
}
