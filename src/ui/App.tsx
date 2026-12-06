import { useEffect, useState } from 'react';
import type { EditorDocument } from '../shared/models/EditorDocument';

export default function App() {
  const [documents, setDocuments] = useState<EditorDocument[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    return window.api.onFileOpened((file) => {
      const doc: EditorDocument = {
        ...file,
        id: crypto.randomUUID(),
        languageId: 'plaintext',
        isDirty: false,
        revision: 0,
        errors: [],
        tokens: [],
      };
      setDocuments((prev) => [...prev, doc]);
      setActiveId(doc.id);
    });
  }, []);

  const updateText = (id: string, text: string) => {
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? { ...doc, textBuffer: text, isDirty: true, revision: doc.revision + 1 }
          : doc,
      ),
    );
  };

  const activeDoc = documents.find((doc) => doc.id === activeId);

  return (
    <main className="flex h-screen flex-col">
      <div role="tablist" className="tabs tabs-lift">
        {documents.map((doc) => (
          <button
            key={doc.id}
            role="tab"
            title={doc.filePath ?? doc.fileName}
            className={`tab ${doc.id === activeId ? 'tab-active' : ''}`}
            onClick={() => setActiveId(doc.id)}
          >
            {doc.fileName}
          </button>
        ))}
      </div>
      {activeDoc ? (
        <textarea
          className="textarea w-full flex-1 resize-none font-mono"
          value={activeDoc.textBuffer}
          onChange={(e) => updateText(activeDoc.id, e.target.value)}
        />
      ) : (
        <p className="p-4 opacity-60">Open a file with File → Open file...</p>
      )}
    </main>
  );
}