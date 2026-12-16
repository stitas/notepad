import type { ReactNode } from 'react';
import type { DiagnosticError } from '../../../shared/models/DiagnosticError';
import type { Token } from '../../../shared/models/Token';
import type { LineRange } from '../../../shared/plugins/positions';

// Wraps each range of `text` with `wrap`, leaving the text between as is.
// Ranges must be sorted and must not overlap.
function wrapRanges<T extends LineRange>(
  text: string,
  ranges: T[],
  wrap: (range: T, content: string, key: number) => ReactNode,
): ReactNode[] {
  // Match the textarea's line endings and the plugins' zero-based positions.
  const displayText = text.replace(/\r\n?/g, '\n');
  const lineStarts = [0];
  for (const newline of displayText.matchAll(/\n/g)) {
    lineStarts.push(newline.index + 1);
  }

  const parts: ReactNode[] = [];
  let end = 0;
  for (const range of ranges) {
    const lineStart = lineStarts[range.line];
    if (lineStart === undefined) continue;
    const start = Math.max(end, lineStart + range.startCol);
    parts.push(displayText.slice(end, start));
    end = Math.max(start, lineStart + range.endCol);
    parts.push(wrap(range, displayText.slice(start, end), start));
  }
  parts.push(displayText.slice(end));
  return parts;
}

export const highlightText = (text: string, tokens: Token[]) =>
  wrapRanges(text, tokens, (token, content, key) => (
    <span key={key} style={{ color: `var(--token-${token.tokenType})` }}>
      {content}
    </span>
  ));

// For a layer of its own over the colored text, so errors and tokens never
// have to be merged.
export const underlineErrors = (text: string, errors: DiagnosticError[]) =>
  wrapRanges(
    text,
    [...errors].sort((a, b) => a.line - b.line || a.startCol - b.startCol),
    (_error, content, key) => (
      <span key={key} className="underline decoration-error decoration-wavy">
        {content}
      </span>
    ),
  );
