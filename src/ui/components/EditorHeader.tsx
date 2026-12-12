import { ChevronLeft, ChevronRight, Save, X } from 'lucide-react';
import type { EditorDocument } from '../../shared/models/EditorDocument';

type EditorHeaderProps = {
  doc: EditorDocument;
  isActive: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onSave: () => void;
  onClose: () => void;
};

export default function EditorHeader({
  doc,
  isActive,
  canMoveLeft,
  canMoveRight,
  onMoveLeft,
  onMoveRight,
  onSave,
  onClose,
}: EditorHeaderProps) {
  return (
    <div
      className={`flex shrink-0 items-center gap-2 px-2 py-1 ${
        isActive ? 'bg-base-300' : 'bg-base-200'
      }`}
    >
      <span
        className="min-w-0 flex-1 truncate text-sm"
        title={doc.filePath ?? doc.fileName}
      >
        {doc.isDirty ? `● ${doc.fileName}` : doc.fileName}
      </span>

      <div className="flex shrink-0 items-center">
        <button
          className="btn btn-ghost btn-xs btn-square"
          title="Move left"
          aria-label="Move left"
          disabled={!canMoveLeft}
          onClick={onMoveLeft}
        >
          <ChevronLeft size={16} />
        </button>

        <button
          className="btn btn-ghost btn-xs btn-square"
          title="Move right"
          aria-label="Move right"
          disabled={!canMoveRight}
          onClick={onMoveRight}
        >
          <ChevronRight size={16} />
        </button>

        <button
          className="btn btn-ghost btn-xs btn-square"
          title="Save"
          aria-label="Save"
          onClick={onSave}
        >
          <Save size={16} />
        </button>

        <button
          className="btn btn-ghost btn-xs btn-square hover:text-error"
          title="Close"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
