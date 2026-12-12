import EditorPane from './components/EditorPane';
import { useEditorSession } from './hooks/useEditorSession';

export default function App() {
  const {
    documents,
    activeDocument,
    setActiveDocument,
    editDocument,
    saveDocument,
    moveDocument,
    closeDocument,
  } = useEditorSession();

  return (
    <main className="flex h-screen flex-col overflow-hidden">
      {documents.length > 0 ? (
        <div className="flex min-h-0 flex-1 divide-x divide-base-300 overflow-x-auto">
          {documents.map((doc, index) => {
            const id = doc.documentId;

            return (
              <EditorPane
                key={id}
                doc={doc}
                isActive={id === activeDocument?.documentId}
                canMoveLeft={index > 0}
                canMoveRight={index < documents.length - 1}
                onSelect={() => setActiveDocument(id)}
                onChange={(text) => editDocument(id, text)}
                onMoveLeft={() => moveDocument(id, 'left')}
                onMoveRight={() => moveDocument(id, 'right')}
                onSave={() => saveDocument(id)}
                onClose={() => closeDocument(id)}
              />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          <h1 className="text-4xl">Hello notepad</h1>
          <p className="opacity-60">Open a file with File → Open file...</p>
        </div>
      )}
    </main>
  );
}