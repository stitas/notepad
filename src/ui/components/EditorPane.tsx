import type { EditorDocument } from '../../shared/models/EditorDocument';
import EditorHeader from './EditorHeader';
import Editor from './Editor';

type EditorPaneProps = {
  doc: EditorDocument;
  isActive: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onSelect: () => void;
  onChange: (text: string) => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onSave: () => void;
  onClose: () => void;
};

export default function EditorPane({
  doc,
  isActive,
  canMoveLeft,
  canMoveRight,
  onSelect,
  onChange,
  onMoveLeft,
  onMoveRight,
  onSave,
  onClose,
}: EditorPaneProps) {
  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      onFocusCapture={onSelect}
      onPointerDown={onSelect}
    >
      <EditorHeader
        doc={doc}
        isActive={isActive}
        canMoveLeft={canMoveLeft}
        canMoveRight={canMoveRight}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
        onSave={onSave}
        onClose={onClose}
      />

      <Editor
        doc={doc}
        isActive={isActive}
        onChange={onChange}
      />
    </section>
  );
}