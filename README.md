# NOTEPAD++`

A lightweight desktop text editor with syntax coloring, live error checking
and a Markdown preview. Currently supports JSON, JavaScript and Markdown files.
Other languages can be added with plugins. Built with Electron, React and Redux.

Project for Vilnius University Software Design course 2026. It implements
another team's [specification](docs/specification.pdf).

## Features

| Feature                          | Priority | Status                                                           |
| -------------------------------- | -------- | ---------------------------------------------------------------- |
| Multi-tab file editing           | Must     | Done                                                             |
| Text buffer with undo/redo       | Must     | Done                                                             |
| Syntax coloring                  | Must     | Done                                                             |
| Error underlines and hover hints | Must     | Done                                                             |
| JSON, JavaScript and Markdown    | Must     | Done                                                             |
| Live Markdown preview            | Should   | Done                                                             |
| Third-party plugins              | Should   | Done                                                             |
| Settings dialog                  | Should   | Done                                                             |
| Projects explorer                | Should   | Not started ([#21](https://github.com/stitas/notepad/issues/21)) |
| Error diagnostics panel          | Could    | Not planned                                                      |

## Documentation

- [Specification](docs/specification.pdf): the original spec we build from.
- [Requirements](docs/requirements.md): each spec requirement, its issues, PRs
  and status.
- [Deviations](docs/deviations.md): where and why the app differs from the
  spec.
- [Architecture](docs/architecture.md): processes, folders, IPC, state and
  validation.
- [Plugins](docs/plugins.md): how to write a third-party language plugin.
- [Contributing](CONTRIBUTING.md): branches, commits and pull requests.

## Download

Get the installer for Linux, Windows or macOS (Apple Silicon) from
[Releases](https://github.com/stitas/notepad/releases).

## How to run

Requires Node.js 22 (see `.nvmrc`). On Linux, `npm run make` also needs
`rpmbuild` older than 4.20 - it fails with newer versions (4.20+).

```bash
npm ci             # install dependencies and git hooks
npm start          # run the app
npm test           # run the tests
npm run typecheck  # check types
npm run lint       # check lint and formatting; npm run lint:fix fixes them
npm run make       # build installers into out/make
```

## Settings

Change settings in **Settings** (`Ctrl+,`). They are saved to `settings.json`
in Electron's per-user [configuration directory](https://www.electronjs.org/docs/latest/api/app#appgetpathname):

| OS      | Path                                                                                         |
| ------- | -------------------------------------------------------------------------------------------- |
| Linux   | `$XDG_CONFIG_HOME/notepad/settings.json` if set, otherwise `~/.config/notepad/settings.json` |
| macOS   | `~/Library/Application Support/notepad/settings.json`                                        |
| Windows | `%APPDATA%\notepad\settings.json`                                                            |

## License

[MIT](LICENSE)
