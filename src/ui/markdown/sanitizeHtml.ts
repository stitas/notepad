import DOMPurify, { type Config } from 'dompurify';

const CONFIG: Config = {
  // HTML only, no SVG or MathML. Scripts, event handlers such as `onclick`
  // and `javascript:` links are always removed by DOMPurify.
  USE_PROFILES: { html: true },
  // The preview is part of the app's page, so a document must not be able to
  // restyle the app, cover it or show forms in it. `input` stays because
  // Markdown task lists (`- [x]`) render as checkboxes.
  FORBID_TAGS: ['style', 'dialog', 'form', 'button', 'textarea', 'select'],
  FORBID_ATTR: ['style', 'class', 'id', 'name'],
  // daisyUI reads `data-theme` on any element.
  ALLOW_DATA_ATTR: false,
};

/** Removes everything from `html` that is unsafe to show in the preview. */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, CONFIG);
}
