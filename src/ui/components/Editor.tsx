import { useRef } from 'react';
import type { EditorDocument } from '../../shared/models/EditorDocument';
import LineNumberGutter from './LineNumberGutter';

type EditorProps = {
  doc: EditorDocument;
  isActive: boolean;
  onChange: (text: string) => void;
};

export default function Editor({
  doc,
  isActive,
  onChange,
}: EditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const tabSize = 4; // TODO later export to settings?

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Tab') {
      e.preventDefault();

      const { selectionStart, selectionEnd } = e.currentTarget; // Cursor position
      const spaces = ' '.repeat(tabSize);
      const updatedText =
        doc.textBuffer.getText().substring(0, selectionStart) +
        spaces +
        doc.textBuffer.getText().substring(selectionEnd);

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
      <div className="flex min-h-full w-max min-w-full">
        <LineNumberGutter lineCount={doc.textBuffer.getLineCount()} />
        <textarea
          ref={textareaRef}
          className="field-sizing-content min-w-0 flex-auto resize-none overflow-hidden font-inherit-mono p-0 whitespace-pre focus:outline-none"
          wrap="off"
          value={doc.textBuffer.getText()}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
    </div>
  );
}