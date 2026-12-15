import { Marked } from 'marked';

/** Turns Markdown into HTML for the preview panel. */
export class MarkdownParser {
  // Own instance, so options set here do not leak into marked's global one.
  private readonly marked = new Marked({ gfm: true });

  /**
   * The result is NOT safe to show as it is: Markdown may contain raw HTML,
   * including scripts, and it is passed through. Sanitize it first.
   */
  toHtml(markdown: string): string {
    return this.marked.parse(markdown, { async: false });
  }
}
