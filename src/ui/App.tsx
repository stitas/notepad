import TabBar from './components/TabBar';
import Editor from './components/Editor';
import { useEditorSession } from './hooks/useEditorSession';

export default function App() {
  const { documents, activeDocument, setActiveDocument, editDocument } =
    useEditorSession();
  const activeDocumentId = activeDocument?.documentId ?? null;

  return (
    <main className="flex h-screen flex-col">
      <TabBar
        documents={documents}
        activeId={activeDocumentId}
        onSelect={(documentId) => setActiveDocument(documentId)}
      />
      {activeDocument ? (
        <Editor
          doc={activeDocument}
          onChange={(text) => editDocument(activeDocument.documentId, text)}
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
