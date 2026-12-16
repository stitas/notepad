import { useMemo, useRef, useState, type MouseEvent } from 'react';
import type { DiagnosticError } from '../../../shared/models/DiagnosticError';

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

export type ErrorHover = { error: DiagnosticError; left: number; top: number };

// The error under the mouse, for a textarea showing `text`. The highlight
// overlay ignores the mouse, so the textarea's events find the error from
// the mouse position. Put `measureRef` on one character of the editor font.
export function useErrorHover(
  text: string,
  errors: DiagnosticError[],
  tabSize: number,
) {
  const measureRef = useRef<HTMLSpanElement>(null);
  const [hover, setHover] = useState<ErrorHover | null>(null);
  const lines = useMemo(() => text.split(/\r\n?|\n/), [text]);

  function onMouseMove(e: MouseEvent<HTMLTextAreaElement>) {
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

  return {
    measureRef,
    // Gone once the errors change, e.g. after an edit.
    hover: hover && errors.includes(hover.error) ? hover : null,
    onMouseMove,
    onMouseLeave: () => setHover(null),
  };
}
