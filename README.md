# Nox

Nox is a desktop notebook for drawings, writing and small interactive tools. Sketch on an [Excalidraw](https://github.com/excalidraw/excalidraw) canvas, write in Markdown, or build a note that runs, and keep all of it in one library on your computer.

**[Try it in your browser](https://nox-demo.litengut.dev)** · [Handbook](docs/README.md) · [Run the desktop app](#run-the-desktop-app)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/canvas-dark.png">
  <img src="docs/screenshots/canvas-light.png" alt="A Nox canvas with a hand-drawn diagram and a working pendulum note embedded below it">
</picture>

## What you can do

| | |
| --- | --- |
| ![A Markdown note with a star rating, a slider and a progress bar between the paragraphs](docs/screenshots/live-blocks.png) | ![A board with Planning, In progress and Done columns](docs/screenshots/project-board.png) |
| **Write Markdown with live blocks.** Ratings, sliders and progress bars sit between paragraphs and save to the note's properties. [Solid blocks](docs/solid-blocks.md) | **Build notes that run.** Each card on this board is a note, and dragging it changes that note's status. [Interactive notes](docs/interactive-notes.md) |
| ![All notes, shown as a grid of cards with tags, statuses and due dates](docs/screenshots/all-notes.png) | ![The command palette, showing four notes that match #launch has:status](docs/screenshots/search.png) |
| **Organize with properties.** Add statuses, dates and tags, then group notes into spaces. [Properties](docs/properties.md) · [Spaces](docs/workspace.md) | **Find anything with ⌘K.** Search notes, tags and properties, or run a command. Use Ctrl+K on Windows and Linux. [Shortcuts](docs/shortcuts.md) |

The desktop app also has:

- **Drawing:** math, formatted text and [PDF pages you can draw on](docs/canvas.md)
- **An assistant** that reads and edits your notes through [Claude, Codex or Antigravity](docs/assistant.md)
- **Git sync** with GitHub or any other remote, and [OneNote sync](docs/sync.md) for canvases
- **Publishing** for interactive notes, as [websites on your Cloudflare account](docs/publishing.md)
- **A graph** of the links between your notes

Notes are saved as files in `~/Documents/Nox/notes`. The web demo keeps its notes in your browser and [leaves some features out](apps/demo/README.md).

## Run the desktop app

You need [Node.js](https://nodejs.org) 22 or later and [Bun](https://bun.sh).

```sh
git clone https://github.com/litengut/itonox.git
cd itonox
bun install
bun run dev
```

`bun run dev` uses your regular notes library, so edits you make there are real.

| Command | What it does |
| --- | --- |
| `bun run dev` | Opens the app and reloads it as you edit the code |
| `bun run build` | Builds the app without opening it |
| `bun run start` | Opens the last build |
| `bun run dist:desktop:app` | Packages a macOS app, signed with your Apple Development certificate if you have one |
| `bun run demo` | Serves the [web demo](apps/demo/README.md) at `http://127.0.0.1:5180` |
| `bun run typecheck` | Checks types in the desktop app |
| `bun run lint:nox` | Lints Nox's own code and checks package boundaries |

## Find your way around the code

The interface is written in [Solid 2](https://github.com/solidjs/solid). Excalidraw stays a React component inside it.

| Folder | Contents |
| --- | --- |
| `apps/electron` | The desktop app: windows, the preload script and packaging |
| `apps/demo` | The web demo |
| `packages/nox` | The interface both apps share |
| `packages/nox-*` | Its parts, such as the canvas, sidebar, library and assistant |
| `extensions` | Built-in extensions: Git, Graph, Instagram, Map, OneNote, PDF and Publishing |
| `packages/excalidraw`, `common`, `element`, `math`, `utils` | The modified Excalidraw editor |

The [architecture diagram](docs/architecture.svg) follows an edit from the interface to the file on disk. For a map of the packages, open [`docs/packages.html`](docs/packages.html) in a browser.

## Credits and license

The canvas is based on [Zsolt Viczián's Excalidraw fork](https://github.com/zsviczian/excalidraw) at commit `bf3fc5a`, with added math support. PDF import follows the approach of [Obsidian Excalidraw](https://github.com/zsviczian/obsidian-excalidraw-plugin).

[MIT](LICENSE)
