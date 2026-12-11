import type { EditorDocument } from '../../shared/models/EditorDocument';
import LineNumberGutter from './LineNumberGutter';

type EditorProps = {
  doc: EditorDocument;
  onChange: (text: string) => void;
};

export default function Editor({ doc, onChange }: EditorProps) {
  return (
    <div className="min-h-0 flex-1 overflow-auto border-t border-base-300">
      <div className="flex min-h-full w-max min-w-full">
        <LineNumberGutter lineCount={doc.textBuffer.getLineCount()} />
        <textarea
          className="field-sizing-content min-w-0 flex-auto resize-none overflow-hidden font-inherit-mono p-0 whitespace-pre focus:outline-none"
          wrap="off"
          value={doc.textBuffer.getText()}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}
