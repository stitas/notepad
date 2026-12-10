import { useRef } from 'react';
import type { EditorDocument } from '../../shared/models/EditorDocument';
import LineNumberGutter from './LineNumberGutter';

type EditorProps = {
  doc: EditorDocument;
  onChange: (text: string) => void;
};

export default function Editor({ doc, onChange }: EditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const tabSize = 4 // TODO later export to settings?

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Tab') {
      e.preventDefault();
      
      const { selectionStart, selectionEnd } = e.currentTarget; // Cursor position
      const spaces = ' '.repeat(tabSize);
      const updatedText = doc.textBuffer.getText().substring(0, selectionStart)
        + spaces
        + doc.textBuffer.getText().substring(selectionEnd);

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
    <div className='flex border-t border-gray-300'>
      <LineNumberGutter lineCount={doc.textBuffer.getLineCount()} />
      <textarea
        ref={textareaRef}
        className="w-full flex-1 resize-none font-inherit-mono p-0 focus:outline-none"
        value={doc.textBuffer.getText()}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
    
  );
}
