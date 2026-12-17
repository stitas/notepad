# Contributing

## Branches

- `master` is always stable. Never commit to it directly.
- Create a new branch from `master` for each task.
- Every task needs a GitHub issue. Create one first if it doesn't exist.
- Name branches `<type>/<issue-number>-<short-description>`:

| Type        | Use for                     | Example                    |
| ----------- | --------------------------- | -------------------------- |
| `feat/`     | New functionality           | `feat/12-find-replace`     |
| `fix/`      | Bug fixes                   | `fix/15-save-dialog-crash` |
| `refactor/` | Code changes, same behavior | `refactor/18-editor-state` |
| `docs/`     | Documentation only          | `docs/21-update-readme`    |
| `chore/`    | Config, dependencies, tools | `chore/23-update-electron` |

Use lowercase words joined with hyphens.

Create the branch from the issue, so it and its PR are linked to the issue:

```
gh issue develop <issue-number> --name <type>/<issue-number>-<short-description> --checkout
```

## Commits

Git hooks are installed by `npm ci` (or `npm install`) ([husky](https://typicode.github.io/husky/) and [lint-staged](https://github.com/lint-staged/lint-staged)).
Before each commit they fix lint issues and format the staged files.

Use the format `<type>(#<issue-number>): <description>`:

```
feat(#12): add find and replace
fix(#15): prevent crash when closing unsaved file
refactor(#18): split editor into components
docs(#21): add setup steps to README
chore(#23): update electron to v33
```

- Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `revert`, `style`, `test`, `wip`.
- Write the description in present tense, starting with a lowercase verb ("add", not "added").
- Keep the first line under 72 characters.
- Make one logical change per commit.

## Pull requests

1. Run `npm run lint`, `npm run typecheck` and `npm test` before pushing.
2. Open a pull request into `master`. Title it like a commit: `feat(#12): add find and replace`.
3. Get at least one review before merging.
4. Squash and merge. (The title will become a commit on `master`)

CI checks every pull request:

- **CI:** lint, format, typecheck, tests, and that the app packages. Packaging
  runs on Linux, Windows and macOS. Windows and macOS run only the tests in
  `tests/main`, so put tests that may behave differently per OS there.
- **PR conventions:** checks the branch name and PR title, and links the PR to
  the issue from the branch name so the issue closes on merge.

## Releases

1. Bump `version` in `package.json` in a PR and merge it.
2. Tag the merge commit on `master` and push the tag:

   ```
   git tag v1.2.0
   git push origin v1.2.0
   ```

The **Release** workflow then creates a GitHub Release with notes and attaches
the installers for Linux (`.deb`, `.rpm`), Windows (`Setup.exe`) and macOS
(`.zip`). The builds are not code-signed, so Windows and macOS warn on first
start.
