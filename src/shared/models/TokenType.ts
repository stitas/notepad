// Token types shared by all language plugins (spec NP-03). Languages reuse a
// type when the meaning is the same, e.g. `string` in JSON and JS, so it gets
// the same color.
export const TOKEN_TYPES = [
  // JSON (#14)
  'key',
  'boolean',
  'null',
  'punctuation',
  // JSON and JS
  'string',
  'number',
  // JS (#15)
  'keyword',
  'comment',
  'function',
  'dataType',
  'fieldName',
  // Markdown (#16)
  'heading',
  'emphasis',
  'link',
  'code',
  'listMarker',
  'quote',
] as const;

export type TokenType = (typeof TOKEN_TYPES)[number];
