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
