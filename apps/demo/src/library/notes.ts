import { assembleNote, type Note } from "@nox/core/notes";
import type { PropertyValues } from "@nox/core/properties";
import liveBlocks from "./live-blocks.md?raw";
import pendulum from "./pendulum.jsx?raw";
import picture from "./picture.json";
import progressBar from "./ProgressBar.jsx?raw";
import projectBoard from "./project-board.jsx?raw";
import welcome from "./welcome.md?raw";

const hour = 60 * 60 * 1000;
const day = 24 * hour;

/** `YYYY-MM-DD` in local time, `days` from `now`. */
function dateIn(now: number, days: number) {
  const date = new Date(now + days * day);
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** The notes of a new demo library, dated around `now`. Links between them use titles. */
export function sampleNotes(now: number): Note[] {
  // Listed newest first, like All notes shows them.
  let age = 0;
  const note = (id: string, kind: string, title: string, data: object, properties: PropertyValues = {}) => {
    age += 5 * hour;
    return assembleNote(
      id,
      { title, kind, created: now - age - 6 * day, modified: now - age, ...properties },
      data,
    );
  };
  const markdown = (id: string, title: string, text: string, properties?: PropertyValues) =>
    note(id, "markdown", title, { text }, properties);

  return [
    markdown("welcome", "Welcome to Nox", welcome, { tags: ["guide"] }),
    note("picture", "canvas", "Nox in one picture", { elements: picture, files: {} }, { tags: ["guide"] }),
    markdown("live-blocks", "Live blocks", liveBlocks, { tags: ["guide"], rating: 4, progress: 60 }),
    note("pendulum", "interactive", "Pendulum lab", { source: pendulum, meta: {} }, {
      tags: ["guide", "physics"],
      description: "A pendulum you can grab. Change its length, or take it to the Moon.",
    }),
    note("project-board", "interactive", "Project board", { source: projectBoard, meta: {} }, {
      tags: ["launch"],
      description: "The launch notes by status. Drag a card to change its note.",
      "interactive:permissions": ["notes:write"],
    }),
    markdown(
      "launch-checklist",
      "Launch checklist",
      `Status: {{status}}, due {{due-date}}.

- [x] Pick a date
- [x] [[Fix the import bug]]
- [ ] [[Record the demo video]]
- [ ] [[Write the announcement]]
- [ ] Tell the people from [[Kickoff notes]]

The same notes appear as cards on the [[Project board]].
`,
      { tags: ["launch"], status: "in-progress", "due-date": dateIn(now, 9) },
    ),
    markdown(
      "announcement",
      "Write the announcement",
      `## Draft

Nox keeps drawings, writing and small tools in one place.

> Lead with what people can do, then show it.

- Open with the video from [[Record the demo video]]
- Link to the [[Launch checklist]] for the team
`,
      { tags: ["launch", "writing"], status: "planning", "due-date": dateIn(now, 7) },
    ),
    markdown(
      "demo-video",
      "Record the demo video",
      `Keep it under a minute.

1. Sketch an idea on a canvas
2. Link it from a note
3. Move its card on the [[Project board]]
`,
      { tags: ["launch"], status: "in-progress", "due-date": dateIn(now, 4) },
    ),
    markdown(
      "import-bug",
      "Fix the import bug",
      `Files with an empty first page stopped the import.

\`\`\`ts
const pages = file.pages.filter((page) => page.items.length > 0);
\`\`\`

Checked with the files from [[Kickoff notes]].
`,
      { tags: ["launch", "code"], status: "done", "due-date": dateIn(now, -1) },
    ),
    markdown(
      "kickoff",
      "Kickoff notes",
      `| Decision | Owner |
| --- | --- |
| Launch in two weeks | Sam |
| One video, no slides | Jo |

Next: turn this into the [[Launch checklist]].
`,
      { tags: ["launch", "meeting"] },
    ),
    note("progress-bar", "interactive", "ProgressBar", {
      source: progressBar,
      meta: { component: { props: [{ name: "value", type: "number", default: "0", description: "0 to 100" }] } },
    }, {
      tags: ["component"],
      description: "A labelled bar for a percentage. Used in Live blocks.",
    }),
  ];
}
