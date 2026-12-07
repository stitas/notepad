import { useEffect, useState } from 'react';
import type { EditorDocument } from '../shared/models/EditorDocument';
import TabBar from './components/TabBar';
import Editor from './components/Editor';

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
      <TabBar documents={documents} activeId={activeId} onSelect={setActiveId} />
      {activeDoc ? (
        <Editor
          doc={activeDoc}
          onChange={(text) => updateText(activeDoc.id, text)}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          <h1 className="text-4xl">Hello notepad</h1>
          <p className="opacity-60">Open a file with File → Open file...</p>
        </div>
      )}
    </main>
  );
}