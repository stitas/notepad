# Contributing

## Branches

- `master` is always stable. Never commit to it directly.
- Create a new branch from `master` for each task.
- Name branches `<type>/<short-description>`:

| Type        | Use for                      | Example                  |
| ----------- | ---------------------------- | ------------------------ |
| `feature/`  | New functionality            | `feature/find-replace`   |
| `fix/`      | Bug fixes                    | `fix/save-dialog-crash`  |
| `refactor/` | Code changes, same behavior  | `refactor/editor-state`  |
| `docs/`     | Documentation only           | `docs/update-readme`     |
| `chore/`    | Config, dependencies, tools  | `chore/update-electron`  |

Use lowercase words joined with hyphens.

## Commits

Use the format `<type>: <description>`:

```
feat: add find and replace
fix: prevent crash when closing unsaved file
refactor: split editor into components
docs: add setup steps to README
chore: update electron to v33
```

- Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `style`, `test`.
- Write the description in present tense, starting with a lowercase verb ("add", not "added").
- Keep the first line under 72 characters.
- Make one logical change per commit.

## Pull requests

1. Run `npm run lint` and `npm run typecheck` before pushing.
2. Open a pull request into `master`.
3. Get at least one review before merging.
4. Squash and merge, then delete the branch.
