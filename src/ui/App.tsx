import { useEffect, useState } from 'react';
import { EditorDocument } from '../shared/models/EditorDocument';
import { TextBuffer } from '../shared/models/TextBuffer';
import TabBar from './components/TabBar';
import Editor from './components/Editor';

export default function App() {
  const [documents, setDocuments] = useState<EditorDocument[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    return window.api.onFileOpened((file) => {
      const doc = new EditorDocument(file);
      setDocuments((prev) => [...prev, doc]);
      setActiveId(doc.documentId);
    });
  }, []);

  // Temporary: swaps in the whole text. EditorSession (#9) will replace this.
  const updateText = (doc: EditorDocument, text: string) => {
    doc.textBuffer = new TextBuffer(text);
    doc.isDirty = true;
    doc.revision++;
    setDocuments((prev) => [...prev]);
  };

  const activeDoc = documents.find((doc) => doc.documentId === activeId);

  return (
    <main className="flex h-screen flex-col">
      <TabBar documents={documents} activeId={activeId} onSelect={setActiveId} />
      {activeDoc ? (
        <Editor
          doc={activeDoc}
          onChange={(text) => updateText(activeDoc, text)}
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