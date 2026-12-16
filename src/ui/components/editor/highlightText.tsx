import type { ReactNode } from 'react';
import type { DiagnosticError } from '../../../shared/models/DiagnosticError';
import type { Token } from '../../../shared/models/Token';

type Range = { start: number; end: number };
type LinePosition = { line: number; startCol: number; endCol: number };

// Colors tokens and underlines errors. They can overlap, so the text is cut
// at every token and error boundary.
export function highlightText(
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

  // Offsets kept within their line, in case a range points past its end.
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
