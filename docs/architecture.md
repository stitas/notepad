# Architecture

The app is an Electron app with three parts that run in separate processes. The
`src/` folders follow those boundaries.

| Folder     | Runs in                    | May import                                   |
| ---------- | -------------------------- | -------------------------------------------- |
| `main/`    | Main process (Node.js)     | `main/`, `shared/`, `electron`, Node modules |
| `preload/` | Preload script (sandboxed) | `preload/`, `shared/`, `electron`            |
| `ui/`      | Renderer (browser page)    | `ui/`, `shared/` only                        |
| `shared/`  | Any of the above           | `shared/` only, no Electron or Node APIs     |

`ui/` never talks to Electron directly. It only uses `window.api`, whose type
comes from `preload/preload.ts` (see `declarations.d.ts`).

## IPC

All channel names live in `shared/ipc/channels.ts`, and the contracts between
the processes (such as `FileApi`) live next to them in `shared/ipc/`.

- **UI → main:** `ipcRenderer.invoke` / `ipcMain.handle`. File calls never
  throw across IPC; they return a `FileResult` (`{ ok: true, value }` or
  `{ ok: false, error }`).
- **main → UI:** `menu:command` and `window:close-requested`. The native menu
  only says which item was clicked (a `MenuCommand`, such as `'open'` or
  `'togglePreview'`), and the UI runs the matching action. On window close,
  the UI asks about unsaved tabs and then sends `window:confirm-close`.

Handlers treat every argument from the renderer as `unknown` and check its
type at runtime, because TypeScript types don't exist there and injected code
could send anything. A wrong type returns `INVALID_ARGUMENT`.

The window relies on Electron's secure defaults (`contextIsolation`,
`sandbox`, no `nodeIntegration`). Don't turn them off in `webPreferences`.

### Example: saving a file

UI thunk → `window.api` → preload → `main/ipc/fileHandlers` (dialog, argument
checks, allowed paths) → `main/services/FileService` (disk) → `FileResult`.

The store gets `FileApi` as the thunk extra argument
(`createAppStore(window.api)` in `ui/main.tsx`), so `shared/` never touches
`window`, and tests can pass a fake API.

## State and validation

Open documents live in a Redux store (`shared/store/`). Each document is an
`EditorDocument` (text in a `TextBuffer`, an `UndoManager`, the unsaved flag,
the revision, and the latest errors and tokens). Reducers change documents
through Immer, so every edit gives React a new object to compare.

Validation is started by a store subscription
(`shared/store/editor/registerValidationListener.ts`). When a document's text
or name changes, it asks `ValidationService` to run the matching plugin 300 ms
after the last edit. The result comes back through `ValidationListener` and is
dropped if the document's revision has moved on since.

Language plugins (`shared/plugins/`) turn text into `Token`s and
`DiagnosticError`s. The UI colors tokens with `ThemeColorMapper` when it draws
them.
