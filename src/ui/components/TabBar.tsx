import type { EditorDocument } from '../../shared/models/EditorDocument';

type TabBarProps = {
  documents: readonly EditorDocument[];
  activeId: string | null;
  onSelect: (id: string) => void;
};

export default function TabBar({ documents, activeId, onSelect }: TabBarProps) {
  return (
    <div role="tablist" className="tabs tabs-lift">
      {documents.map((doc) => (
        <button
          key={doc.documentId}
          role="tab"
          title={doc.filePath ?? doc.fileName}
          className={`tab ${doc.documentId === activeId ? 'tab-active' : ''}`}
          onClick={() => onSelect(doc.documentId)}
        >
          {doc.fileName}
        </button>
      ))}
    </div>
  );
}
