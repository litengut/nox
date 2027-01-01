# Assistant and AI activity

## Start a conversation

Open a note and choose **Show Claude** from the command palette. Use **Library chat with Claude** for questions across notes. Open **All chats** to revisit a conversation or **New chat** for a fresh one. You can expand the panel to full screen, select an available model and effort level, attach files, images or PDFs, and stop a running request. Use **Regenerate** to request a new response.

The model picker includes Claude, Antigravity and Codex providers. Available models and effort levels vary. A note chat carries context from the open note. Name the target when several notes have similar titles. For a read-only review, ask for findings in chat. For an edit, specify which part may change. For example, “In Launch checklist, add an unchecked task under Next steps. Keep the rest of the text unchanged.”

## What the assistant can do

| Task | Example |
| --- | --- |
| Find and compare notes | “List the notes tagged #work with a deadline this month. Show the source titles.” |
| Edit Markdown | “Replace only the agenda section with a numbered list.” |
| Organize properties | “Add the review tag to these three notes and preserve their other tags.” |
| Work on a canvas | “Turn this table into a chart beside the existing diagram and check for overlap.” |
| Build interactive content | “Add a slider that previews Progress while dragging and saves on release.” |
| Manage the workspace | “Create a space for Design and save the query #design & !status:done.” |
| Explain Nox | “How can I turn this note into a template?” |

The assistant uses Nox tools. It can read and modify notes, change settings, manage tabs and spaces, open export dialogs and initiate Git sync. Some actions need confirmation inside the app. Review pending dialogs and check the resulting note. A stopped request can leave earlier edits in place. Chat attachments and relevant note content can be sent to the configured AI provider.

## Indexing, tags and activity

In **Settings**, control **Automatic AI indexing** and **Automatic AI tagging** separately. Indexing can produce a description, summary and search terms and can name untitled notes. It starts about 12 seconds after you stop editing. Automatic tagging can add up to four tags at a time. It prefers tags you already use and doesn't add back one you removed. Use **Index and summarize notes with Claude** for a batch or **Regenerate AI summary and tags** on one note. Check **Show AI activity** for background work.

## Daily recap

Nox keeps one **Daily recap** note: **Working on** and **Planned** as checklists, then what you got done, one section per day. Each section has a foldable heading per project, pull requests are links and ==needs you== marks work waiting on you. Ticking an open item moves it to today. It reads your [T3 Code](https://t3.codes) chats, fills in the last week on its first run and updates every hour while Nox is open. Older days stay in the note, as does text you add below it. **Update daily recap** in the command palette, or asking the assistant, refreshes it right away and rewrites the last week. Your messages and the last reply of each recent chat are sent to the configured AI provider. Tool output is left out. Turn the extension off under **Settings → Extensions** to stop it.

To include other machines or change the model, add `recap.json` to the app's data folder (`~/Library/Application Support/Itonox` on macOS). Each host needs passwordless SSH and `sqlite3`. While a host is unreachable its earlier items stay in the note, and they are filled in once it answers again. On macOS, allow Nox under **System Settings → Privacy & Security → Local Network** to reach machines at home.

```json
{ "sshHosts": [{ "name": "server", "ssh": "me@server" }], "notCovered": ["Work PC"], "model": "claude-sonnet-5-5" }
```

## Finding help from the agent

The built-in agent can read this [handbook](README.md) without opening or editing a note. These tool inputs are for the agent. In chat, just ask the question.

| Tool input for `interactive_docs` | Result |
| --- | --- |
| `{}` | Handbook topics and installed UI SDK guides, components and utilities |
| `{"topic":"help"}` | Handbook contents |
| `{"query":"inline component"}` | Matching handbook passages and topic names |
| `{"topic":"templates"}` | Complete template guide |
| `{"topic":"nox"}` | Interactive SDK reference, including globals and permissions |
| `{"topic":"property-previews"}` | The preview API and two working examples |
| `{"topic":"slider"}` | Installed UI SDK slider reference |

For the agent, use `get_app_state` for current definitions, preferences and tabs. Use `search_notes` or `list_notes` to identify targets and `read_note` for their actual content. Read `read_interactive_note` diagnostics before repairing an interactive view. Look up available commands with `list_commands` before using `run_command`. Documentation describes features and examples. The live library determines which notes, components and options exist.

## Connect T3 Code or another MCP client

In the desktop app, open **Settings → External agents** and enable **Local MCP server**.
Keep Nox open. The client must run on the same computer as Nox. A remote
T3 Code environment cannot reach your Mac through its own loopback address.

1. In T3 Code, add an HTTP MCP server named `nox` in the local environment.
   Use `http://127.0.0.1:47831/mcp` and Streamable HTTP.
2. Select **Copy token** in Nox. Use the token in the client's secret field
   for the `Authorization` header with the prefix `Bearer ` (including the space).
   If the client accepts an `mcpServers` JSON object, **Copy JSON config**
   includes both the address and credentials. Keep that JSON out of source control.
3. Reconnect the client and ask it to find a note by title and summarize it.
   Check **Recent activity** for the tool name, time and result. Nox keeps
   the last 30 calls in memory and omits arguments and note contents.

Access starts read-only. Any client with the token can inspect workspace state,
search the entire current library and read notes. **Allow changes** also enables
the built-in editing, canvas, screenshot, navigation, export, indexing and
preference tools. Changes affect the live library. Reconnect after changing
permissions if your client caches its tool list.

**Replace token** invalidates the shared token for every client. Turning the
server off removes the saved token. Nox stores the token encrypted using
the system keyring. If the server is offline, check the keyring and whether
another Nox instance already occupies port 47831.
