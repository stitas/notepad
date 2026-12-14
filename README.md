# NOTEPAD++`

Project for Vilnius University Software Design course 2026

## How to run

Start the program using:

```bash
npm start
```

Lint using:

```bash
npm run lint
```

```bash
npm run lint:fix
```

## Theme settings

Create `settings.json` in Electron's per-user configuration directory and
restart the app after editing it. [Electron app paths](https://www.electronjs.org/docs/latest/api/app#appgetpathname)

| OS      | Path                                                                                         |
| ------- | -------------------------------------------------------------------------------------------- |
| Linux   | `$XDG_CONFIG_HOME/notepad/settings.json` if set, otherwise `~/.config/notepad/settings.json` |
| macOS   | `~/Library/Application Support/notepad/settings.json`                                        |
| Windows | `%APPDATA%\notepad\settings.json`                                                            |

## Architecture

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

### IPC

All channel names live in `shared/ipc/channels.ts`, and the contracts between
the processes (such as `FileApi`) live next to them in `shared/ipc/`.

- **UI → main:** `ipcRenderer.invoke` / `ipcMain.handle`. File calls never
  throw across IPC; they return a `FileResult` (`{ ok: true, value }` or
  `{ ok: false, error }`).
- **main → UI:** only `menu:command`. The native menu says which item was
  clicked (`'open' | 'save' | 'saveAs'`), and the UI runs the matching action.

Handlers treat every argument from the renderer as `unknown` and check its
type at runtime, because TypeScript types don't exist there and injected code
could send anything. A wrong type returns `INVALID_ARGUMENT`.

The window relies on Electron's secure defaults (`contextIsolation`,
`sandbox`, no `nodeIntegration`). Don't turn them off in `webPreferences`.

#### Example (saving a file) steps

UI thunk → `window.api` → preload → `main/ipc/fileHandlers` (dialog, argument
checks, allowed paths) → `main/services/FileService` (disk) → `FileResult`.

The store gets `FileApi` as the thunk extra argument
(`createAppStore(window.api)` in `ui/main.tsx`), so `shared/` never touches
`window`, and tests can pass a fake API.
