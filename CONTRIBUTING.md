# Contributing

## Branches

- `master` is always stable. Never commit to it directly.
- Create a new branch from `master` for each task.
- Every task needs a GitHub issue. Create one first if it doesn't exist.
- Name branches `<type>/<issue-number>-<short-description>`:

| Type        | Use for                      | Example                     |
| ----------- | ---------------------------- | --------------------------- |
| `feature/`  | New functionality            | `feature/12-find-replace`   |
| `fix/`      | Bug fixes                    | `fix/15-save-dialog-crash`  |
| `refactor/` | Code changes, same behavior  | `refactor/18-editor-state`  |
| `docs/`     | Documentation only           | `docs/21-update-readme`     |
| `chore/`    | Config, dependencies, tools  | `chore/23-update-electron`  |

Use lowercase words joined with hyphens.

## Commits

Use the format `<type>(#<issue-number>): <description>`:

```
feat(#12): add find and replace
fix(#15): prevent crash when closing unsaved file
refactor(#18): split editor into components
docs(#21): add setup steps to README
chore(#23): update electron to v33
```

- Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `style`, `test`.
- Write the description in present tense, starting with a lowercase verb ("add", not "added").
- Keep the first line under 72 characters.
- Make one logical change per commit.

## Pull requests

1. Run `npm run lint` and `npm run typecheck` before pushing.
2. Open a pull request into `master`.
   Add `Closes #<issue-number>` to the description so the issue closes on merge.
3. Get at least one review before merging.
4. Squash and merge, then delete the branch.
