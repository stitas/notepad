import { immerable } from 'immer';

const LINE_BREAK = /\r?\n/;

/** Text of one file, stored in memory as a list of lines. */
export class TextBuffer {
  [immerable] = true;

  private lines: string[];

  constructor(text = '') {
    this.lines = text.split(LINE_BREAK);
  }

  setText(text: string): void {
    this.lines = text.split(LINE_BREAK);
  }

  getText(lineBreak = '\n'): string {
    return this.lines.join(lineBreak);
  }

  getLine(n: number): string {
    if (n < 0 || n >= this.lines.length) {
      throw new RangeError(`Line ${n} does not exist`);
    }
    return this.lines[n];
  }

  getLineCount(): number {
    return this.lines.length;
  }
}
