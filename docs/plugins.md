# Writing a language plugin

A plugin adds coloring and error checking for one or more file types. It is a
folder with a `manifest.json` and one JavaScript file.

## Where plugins go

Put each plugin in its own folder inside `plugins/` in the app's per-user
folder (the same folder as `settings.json`, see the [README](../README.md#settings)). The Plugin Manager
(**Plugins** in the menu) has a button that opens this folder, and **Reload all
plugins** loads changes without restarting the app.

```
plugins/
  python/
    manifest.json
    plugin.js
```

## manifest.json

All fields are required. A plugin with a missing or invalid field is skipped,
and the reason is printed in the terminal the app was started from.

```json
{
  "pluginId": "python",
  "name": "Python",
  "version": "1.0.0",
  "languageIds": ["python"],
  "fileExtensions": [".py", ".pyw"],
  "entryPoint": "plugin.js"
}
```

- `pluginId` must be unique. A plugin that reuses an ID, including a bundled
  one (`json`, `markdown`, `javascript`), is skipped.
- `fileExtensions` decides which files the plugin handles. If a third-party
  plugin claims an extension a bundled plugin also has, the third-party one
  wins.
- `entryPoint` is a path inside the plugin folder.

## The entry point

The entry point is a JavaScript ES module that exports two synchronous
functions. Both get the whole text of the file and return an array.

```js
export function tokenize(text) {
  // One entry per colored piece of text.
  return [{ line: 0, startCol: 0, endCol: 3, tokenType: 'keyword' }];
}

export function validate(text) {
  // One entry per problem to underline.
  return [
    {
      line: 0,
      startCol: 4,
      endCol: 9,
      message: "Unknown word 'pritn'",
      suggestion: "Did you mean 'print'?",
      severity: 'error',
      errorType: 'syntax',
    },
  ];
}
```

Rules for the results:

- `line` and the columns start at 0. `endCol` is the first column after the
  marked text, and a range can't go past the end of its line.
- `tokenType` must be one of the types in `src/shared/models/TokenType.ts`
  (for example `keyword`, `string`, `number`, `comment`, `function`).
- `severity` is `"error"` or `"warning"`. `errorType` is `"syntax"` or
  `"punctuation"`; the footer counts each separately.
- `suggestion` is shown in the hover box. Use `""` if there is none.

If a function throws or returns an invalid result, the app keeps the previous
results for that file and shows a warning. A plugin that takes longer than 7
seconds to load is skipped.

## Security

Plugins run inside the app's window with the same access as the app's own
code. Only install plugins you trust.
