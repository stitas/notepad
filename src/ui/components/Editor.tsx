import { useMemo, useRef, type ReactNode } from 'react';
import type { EditorDocument } from '../../shared/models/EditorDocument';
import type { Token } from '../../shared/models/Token';
import { useSettings } from '../settings/SettingsContext';
import LineNumberGutter from './LineNumberGutter';

type EditorProps = {
  doc: EditorDocument;
  isActive: boolean;
  onChange: (text: string) => void;
};

function highlightText(text: string, tokens: Token[]): ReactNode[] {
  // Match the textarea's line endings and the tokenizer's zero-based positions.
  const displayText = text.replace(/\r\n?/g, '\n');
  const lineStarts = [0];
  for (const newline of displayText.matchAll(/\n/g)) {
    lineStarts.push(newline.index + 1);
  }

  const parts: ReactNode[] = [];
  let end = 0;
  for (const token of tokens) {
    const lineStart = lineStarts[token.line];
    const start = lineStart + token.startCol;
    parts.push(displayText.slice(end, start));
    end = lineStart + token.endCol;
    parts.push(
      <span key={start} style={{ color: `var(--token-${token.tokenType})` }}>
        {displayText.slice(start, end)}
      </span>,
    );
  }
  parts.push(displayText.slice(end));
  return parts;
}

export default function Editor({ doc, isActive, onChange }: EditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { tabSize } = useSettings().settings;
  const text = doc.textBuffer.getText();
  const highlightedText = useMemo(
    () => (doc.tokens.length ? highlightText(text, doc.tokens) : null),
    [text, doc.tokens],
  );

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
          // A new pane takes the cursor, so typing doesn't go to the old one.
          autoFocus={isActive}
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
        />
      </div>
    </div>
  );
}
