import type { Space, SpacesState } from "@nox/core/spaces";
import "@nox/query/augment";
import type { LibraryContent } from "../storage";
import { sampleNotes } from "./notes";

type Look = { color: string; icon?: string };
const option = (id: string, name: string, look: Look) => ({ id, name, look });

const property = (id: string, name: string, type: LibraryContent["properties"]["properties"][number]["type"], icon: string) => ({
  id,
  key: id,
  name,
  type,
  icon,
  access: "editable" as const,
  owner: "user",
  showOnCard: true,
  hideWhenEmpty: true,
});

const properties: LibraryContent["properties"] = {
  version: 3,
  properties: [
    property("status", "Status", {
      id: "select",
      options: [
        option("planning", "Planning", { color: "sky-500", icon: "Idea" }),
        option("in-progress", "In progress", { color: "amber-500", icon: "Work" }),
        option("done", "Done", { color: "emerald-500", icon: "Flag" }),
      ],
    }, "Flag"),
    property("due-date", "Due date", { id: "date" }, "Calendar"),
    property("rating", "Rating", { id: "number" }, "Star"),
    property("progress", "Progress", { id: "number" }, "Tag"),
  ],
  customTypes: [],
  hiddenOverviewTags: [],
};

const note = (id: string) => `note:${id}`;

const space = (
  fields: Pick<Space, "id" | "name" | "icon" | "tabs" | "pinned" | "active"> & {
    theme: string;
    queries: { name: string; expression: string }[];
  },
): Space => {
  const { theme, queries, ...rest } = fields;
  return {
    ...rest,
    look: { theme },
    preview: null,
    data: {
      query: {
        folders: queries.map(({ name, expression }) => ({
          id: `${rest.id}-${name.toLowerCase().replaceAll(" ", "-")}`,
          name,
          expression,
          syntaxVersion: 2,
          layout: { as: "list" },
        })),
      },
    },
  };
};

const spaces: SpacesState = {
  version: 2,
  activeId: "start",
  essentials: [note("welcome"), note("project-board")],
  spaces: [
    space({
      id: "start",
      name: "Start here",
      icon: "Sparkles",
      theme: "night",
      tabs: [note("picture"), note("live-blocks"), note("pendulum")],
      pinned: [],
      active: note("welcome"),
      queries: [{ name: "Guides", expression: "#guide" }],
    }),
    space({
      id: "launch",
      name: "Launch",
      icon: "Rocket",
      theme: "lagoon",
      tabs: [note("launch-checklist"), note("announcement")],
      pinned: [note("project-board")],
      active: note("project-board"),
      queries: [
        { name: "By status", expression: "has:status group:status" },
        { name: "Not done", expression: "has:status !status:done" },
      ],
    }),
  ],
};

/** What a first visit starts with. */
export const sampleLibrary = (now: number): LibraryContent => ({
  notes: sampleNotes(now),
  spaces,
  properties,
});
