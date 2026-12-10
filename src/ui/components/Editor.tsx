import type { EditorDocument } from '../../shared/models/EditorDocument';

type EditorProps = {
  doc: EditorDocument;
  onChange: (text: string) => void;
};

export default function Editor({ doc, onChange }: EditorProps) {
  return (
    <textarea
      className="textarea w-full flex-1 resize-none font-mono"
      value={doc.textBuffer.getText()}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
