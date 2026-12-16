import { useLayoutEffect, useMemo, useRef } from 'react';
import type { DiagnosticError } from '../../shared/models/DiagnosticError';
import type { EditorDocument } from '../../shared/models/EditorDocument';
import { useSettings } from '../settings/SettingsContext';
import ErrorTooltip from './editor/ErrorTooltip';
import { highlightText, underlineErrors } from './editor/highlightText';
import { useErrorHover } from './editor/useErrorHover';
import LineNumberGutter from './LineNumberGutter';

type EditorProps = {
  doc: EditorDocument;
  isActive: boolean;
  onChange: (text: string) => void;
};

const NO_ERRORS: DiagnosticError[] = [];

// A layer drawn under the textarea's text, in the same place and font.
const OVERLAY =
  'pointer-events-none absolute inset-0 col-start-2 col-end-3 row-start-1 row-end-2 overflow-hidden font-inherit-mono whitespace-pre';

export default function Editor({ doc, isActive, onChange }: EditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { tabSize, validationEnabled } = useSettings().settings;
  const text = doc.textBuffer.getText();
  const { tokens } = doc;
  // Validation still runs when it is off; its errors are just not shown.
  const errors = validationEnabled ? doc.errors : NO_ERRORS;
  const highlightedText = useMemo(
    () => (tokens.length ? highlightText(text, tokens) : null),
    [text, tokens],
  );
  const underlinedErrors = useMemo(
    () => (errors.length ? underlineErrors(text, errors) : null),
    [text, errors],
  );
  const { measureRef, hover, onMouseMove, onMouseLeave } = useErrorHover(
    text,
    errors,
    tabSize,
  );
  const { selection } = doc;

  // Undo and redo replace the whole value, which moves the caret to the end,
  // so select the text they changed instead.
  useLayoutEffect(() => {
    if (selection)
      textareaRef.current?.setSelectionRange(selection.start, selection.end);
  }, [selection]);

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
        {/* One character of the editor font, to map the mouse to a column. */}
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
            className={`${OVERLAY} forced-colors:hidden`}
          >
            {highlightedText}
          </pre>
        )}
        {underlinedErrors && (
          <pre
            aria-hidden="true"
            style={{ tabSize }}
            className={`${OVERLAY} text-transparent`}
          >
            {underlinedErrors}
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
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
        />
        {hover && <ErrorTooltip hover={hover} />}
      </div>
    </div>
  );
}
