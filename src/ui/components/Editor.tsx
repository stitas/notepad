import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { DiagnosticError } from '../../shared/models/DiagnosticError';
import type { EditorDocument } from '../../shared/models/EditorDocument';
import type { Token } from '../../shared/models/Token';
import { useSettings } from '../settings/SettingsContext';
import LineNumberGutter from './LineNumberGutter';

type EditorProps = {
  doc: EditorDocument;
  isActive: boolean;
  onChange: (text: string) => void;
};

type Range = { start: number; end: number };
type LinePosition = { line: number; startCol: number; endCol: number };

// Colors tokens and underlines errors. They can overlap, so the text is cut
// at every token and error boundary.
function highlightText(
  text: string,
  tokens: Token[],
  errors: DiagnosticError[],
): ReactNode[] {
  // Match the textarea's line endings and the tokenizer's zero-based positions.
  const displayText = text.replace(/\r\n?/g, '\n');
  const lineStarts = [0];
  for (const newline of displayText.matchAll(/\n/g)) {
    lineStarts.push(newline.index + 1);
  }

  // Offsets kept within their line: errors are not moved along with edits,
  // so until validation runs again they may point past the text.
  const toRange = ({ line, startCol, endCol }: LinePosition) => {
    const lineStart = lineStarts[line];
    if (lineStart === undefined) return undefined;
    const lineEnd = (lineStarts[line + 1] ?? displayText.length + 1) - 1;
    const start = Math.min(lineStart + startCol, lineEnd);
    const end = Math.min(lineStart + endCol, lineEnd);
    return end > start ? { start, end } : undefined;
  };
  const tokenRanges = tokens.flatMap((token) => {
    const range = toRange(token);
    return range ? [{ ...range, tokenType: token.tokenType }] : [];
  });
  const errorRanges = errors
    .flatMap((error) => toRange(error) ?? [])
    .sort((a, b) => a.start - b.start);

  const cuts = new Set([0, displayText.length]);
  for (const { start, end } of [...tokenRanges, ...errorRanges]) {
    cuts.add(start);
    cuts.add(end);
  }
  const points = [...cuts].sort((a, b) => a - b);

  // The first range that has not ended before `offset`, if it has started.
  const findAt = <T extends Range>(
    ranges: T[],
    next: number,
    offset: number,
  ) => {
    while (next < ranges.length && ranges[next].end <= offset) next++;
    const range = ranges[next];
    return { next, range: range && range.start <= offset ? range : undefined };
  };

  const parts: ReactNode[] = [];
  let nextToken = 0;
  let nextError = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const content = displayText.slice(start, points[i + 1]);
    const token = findAt(tokenRanges, nextToken, start);
    const error = findAt(errorRanges, nextError, start);
    nextToken = token.next;
    nextError = error.next;
    if (!token.range && !error.range) {
      parts.push(content);
      continue;
    }
    parts.push(
      <span
        key={start}
        style={
          token.range
            ? { color: `var(--token-${token.range.tokenType})` }
            : undefined
        }
        className={
          error.range ? 'underline decoration-error decoration-wavy' : undefined
        }
      >
        {content}
      </span>,
    );
  }
  return parts;
}

// Columns a tab takes up depend on where it starts.
function charWidth(char: string, visualCol: number, tabSize: number): number {
  return char === '\t' ? tabSize - (visualCol % tabSize) : 1;
}

// The column `col` is drawn at, counting tabs as several columns.
function visualColumn(lineText: string, col: number, tabSize: number): number {
  let visualCol = 0;
  for (let i = 0; i < col && i < lineText.length; i++) {
    visualCol += charWidth(lineText[i], visualCol, tabSize);
  }
  return visualCol;
}

// The character under `x` pixels from the start of the line.
function columnAt(
  lineText: string,
  x: number,
  cellWidth: number,
  tabSize: number,
): number {
  let visualCol = 0;
  for (let col = 0; col < lineText.length; col++) {
    visualCol += charWidth(lineText[col], visualCol, tabSize);
    if (x < visualCol * cellWidth) return col;
  }
  return lineText.length;
}

const NO_ERRORS: DiagnosticError[] = [];

type Hover = { error: DiagnosticError; left: number; top: number };

export default function Editor({ doc, isActive, onChange }: EditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // One character of the editor font, to map the mouse to a column.
  const measureRef = useRef<HTMLSpanElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const { tabSize, validationEnabled } = useSettings().settings;
  const text = doc.textBuffer.getText();
  const { tokens } = doc;
  // Validation still runs when it is off; its errors are just not shown.
  const errors = validationEnabled ? doc.errors : NO_ERRORS;
  const highlightedText = useMemo(
    () =>
      tokens.length || errors.length
        ? highlightText(text, tokens, errors)
        : null,
    [text, tokens, errors],
  );
  const lines = useMemo(() => text.split(/\r\n?|\n/), [text]);

  // The overlay ignores the mouse, so the textarea finds the error under it.
  function onMouseMove(e: React.MouseEvent<HTMLTextAreaElement>) {
    const cell = measureRef.current?.getBoundingClientRect();
    if (!cell?.width || !cell.height) return;
    const textarea = e.currentTarget;
    const rect = textarea.getBoundingClientRect();
    const line = Math.floor((e.clientY - rect.top) / cell.height);
    const lineText = lines[line] ?? '';
    const col = columnAt(lineText, e.clientX - rect.left, cell.width, tabSize);
    const error = errors.find(
      (error) =>
        error.line === line && error.startCol <= col && col < error.endCol,
    );
    setHover((previous) => {
      if (!error) return null;
      if (previous?.error === error) return previous;
      const startCol = visualColumn(lineText, error.startCol, tabSize);
      return {
        error,
        left: textarea.offsetLeft + startCol * cell.width,
        top: textarea.offsetTop + (line + 1) * cell.height,
      };
    });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Tab') {
      e.preventDefault();

      const { selectionStart, selectionEnd } = e.currentTarget; // Cursor position
      const spaces = ' '.repeat(tabSize);
      const updatedText =
        text.substring(0, selectionStart) +
        spaces +
        text.substring(selectionEnd);

      onChange(updatedText);

      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = selectionStart + spaces.length;
          textareaRef.current.selectionEnd = selectionStart + spaces.length;
        }
      });
    }
  }

  return (
    <div
      className={`min-h-0 flex-1 overflow-auto border-t-2 ${
        isActive ? 'border-primary' : 'border-base-300'
      }`}
    >
      <div className="relative isolate grid min-h-full w-max min-w-full grid-cols-[auto_1fr]">
        <LineNumberGutter lineCount={doc.textBuffer.getLineCount()} />
        <span
          ref={measureRef}
          aria-hidden="true"
          className="invisible absolute font-inherit-mono whitespace-pre"
        >
          0
        </span>
        {highlightedText && (
          <pre
            aria-hidden="true"
            style={{ tabSize }}
            className="pointer-events-none absolute inset-0 col-start-2 col-end-3 row-start-1 row-end-2 overflow-hidden font-inherit-mono whitespace-pre forced-colors:hidden"
          >
            {highlightedText}
          </pre>
        )}
        <textarea
          ref={textareaRef}
          style={{ tabSize }}
          className={`relative col-start-2 row-start-1 field-sizing-content min-w-0 resize-none overflow-hidden bg-transparent font-inherit-mono p-0 whitespace-pre caret-base-content selection:bg-primary/35 focus:outline-none ${
            highlightedText
              ? 'text-transparent selection:text-transparent forced-colors:text-base-content forced-colors:selection:text-base-content'
              : ''
          }`}
          spellCheck={false}
          wrap="off"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onMouseMove={onMouseMove}
          onMouseLeave={() => setHover(null)}
        />
        {hover && errors.includes(hover.error) && (
          <div
            role="tooltip"
            style={{ left: hover.left, top: hover.top }}
            className="pointer-events-none absolute z-10 rounded border border-error bg-base-100 px-2 py-1 text-sm whitespace-nowrap shadow"
          >
            <div>{hover.error.message}</div>
            {hover.error.suggestion && (
              <div className="opacity-70">{hover.error.suggestion}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
