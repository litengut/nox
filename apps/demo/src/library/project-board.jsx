// Every card is a note in this library. Dropping one changes that note's Status.
export default function ProjectBoard() {
  const status = nox.propertyDefinitions().find((def) => def.key === "status");
  const due = nox.propertyDefinitions().find((def) => def.key === "due-date");
  const notes = nox.useNotes("has:status");

  const dnd = Kit.createDragDrop({
    onDrop: (id, column) => nox.updateNote(id, { properties: { [status.id]: column } }),
  });

  if (!status) return <p class="p-6 text-fg-muted">Add a Status property to use this board.</p>;
  return (
    <div class="bg-dots grid min-h-full auto-cols-[minmax(200px,1fr)] grid-flow-col gap-4 overflow-auto p-6">
      <For each={status.type.options}>
        {(option) => {
          const cards = createMemo(() =>
            notes()
              .filter((note) => note.properties[status.id] === option.id)
              .sort((a, b) =>
                String(a.properties[due?.id] ?? "9").localeCompare(String(b.properties[due?.id] ?? "9")),
              ),
          );
          return (
            <Kit.DropZone
              dnd={dnd}
              id={option.id}
              class={cn(Kit.styles.cardSection, "min-h-64 content-start data-over:bg-accent-soft")}
            >
              <h2 class={Kit.styles.sectionLabel}>
                {option.name} · {cards().length}
              </h2>
              <For each={cards()} keyed={(note) => note.id}>
                {(note) => (
                  <Kit.Draggable
                    dnd={dnd}
                    item={note().id}
                    label={note().title}
                    class="cursor-grab rounded-md bg-surface p-3 shadow-card data-dragging:opacity-40"
                  >
                    <button
                      type="button"
                      class="cursor-pointer border-0 bg-transparent p-0 text-left text-[13px] font-medium text-fg hover:text-accent"
                      onClick={() => nox.openNote(note().id)}
                    >
                      {note().title}
                    </button>
                    <Show when={due && note().properties[due.id]}>
                      <p class="m-0 mt-1 text-xs text-fg-muted">
                        Due {lib.dateFns.format(lib.dateFns.parseISO(note().properties[due.id]), "d MMM")}
                      </p>
                    </Show>
                  </Kit.Draggable>
                )}
              </For>
            </Kit.DropZone>
          );
        }}
      </For>
    </div>
  );
}
