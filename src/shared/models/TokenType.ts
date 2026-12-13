// Token types shared by all language plugins (spec NP-03). Languages reuse a
// type when the meaning is the same, e.g. `string` in JSON and JS, so it gets
// the same color.
export type TokenType =
  // JSON (#14)
  | 'key'
  | 'boolean'
  | 'null'
  | 'punctuation'
  // JSON and JS
  | 'string'
  | 'number'
  // JS (#15)
  | 'keyword'
  | 'comment'
  | 'function'
  | 'dataType'
  | 'fieldName'
  // Markdown (#16)
  | 'heading'
  | 'emphasis'
  | 'link'
  | 'code'
  | 'listMarker'
  | 'quote';
