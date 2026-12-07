import type { EditorDocument } from '../../shared/models/EditorDocument';

type TabBarProps = {
  documents: EditorDocument[];
  activeId: string | null;
  onSelect: (id: string) => void;
};

export default function TabBar({ documents, activeId, onSelect }: TabBarProps) {
  return (
    <div role="tablist" className="tabs tabs-lift">
      {documents.map((doc) => (
        <button
          key={doc.id}
          role="tab"
          title={doc.filePath ?? doc.fileName}
          className={`tab ${doc.id === activeId ? 'tab-active' : ''}`}
          onClick={() => onSelect(doc.id)}
        >
          {doc.fileName}
        </button>
      ))}
    </div>
  );
}