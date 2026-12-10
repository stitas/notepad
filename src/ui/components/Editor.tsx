import type { EditorDocument } from '../../shared/models/EditorDocument';
import LineNumberGutter from './LineNumberGutter';

type EditorProps = {
  doc: EditorDocument;
  onChange: (text: string) => void;
};

export default function Editor({ doc, onChange }: EditorProps) {
  return (
    <div className='flex border-t border-gray-300'>
      <LineNumberGutter lineCount={doc.textBuffer.getLineCount()} />
      <textarea
        className="w-full flex-1 resize-none font-inherit-mono p-0 focus:outline-none overflow-x whitespace-pre"
        value={doc.textBuffer.getText()}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
    
  );
}
