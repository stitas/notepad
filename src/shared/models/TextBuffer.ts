import type { Position } from './Position';

const LINE_BREAK = /\r?\n/;

/** Text of one file, stored in memory as a list of lines. */
export class TextBuffer {
  private lines: string[];

  constructor(text = '') {
    this.lines = text.split(LINE_BREAK);
  }

  getText(): string {
    return this.lines.join('\n');
  }

  getLine(n: number): string {
    if (n < 0 || n >= this.lines.length) {
      throw new RangeError(`Line ${n} does not exist`);
    }
    return this.lines[n];
  }

  /** Replaces the text from `start` up to (not including) `end`. */
  replace(start: Position, end: Position, text: string): void {
    this.checkPosition(start);
    this.checkPosition(end);
    if (
      start.line > end.line ||
      (start.line === end.line && start.column > end.column)
    ) {
      throw new RangeError('Start is after end');
    }

    const before = this.lines[start.line].slice(0, start.column);
    const after = this.lines[end.line].slice(end.column);
    const newLines = text.split(LINE_BREAK);
    newLines[0] = before + newLines[0];
    newLines[newLines.length - 1] += after;

    const removedCount = end.line - start.line + 1;
    this.lines.splice(start.line, removedCount, ...newLines);
  }

  private checkPosition({ line, column }: Position): void {
    const lineText = this.getLine(line);
    if (column < 0 || column > lineText.length) {
      throw new RangeError(`Column ${column} does not exist on line ${line}`);
    }
  }
}
