import { Fragment, useRef } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import EditorPane from './components/EditorPane';
import PluginDialog from './components/PluginDialog';
import { useEditorSession } from './hooks/useEditorSession';

export default function App() {
  const pluginDialog = useRef<HTMLDialogElement>(null);
  const {
    documents,
    activeDocument,
    setActiveDocument,
    editDocument,
    saveDocument,
    moveDocument,
    closeDocument,
  } = useEditorSession(() => pluginDialog.current?.showModal());

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-base-100 text-base-content">
      <PluginDialog ref={pluginDialog} />
      {documents.length > 0 ? (
        <Group orientation="horizontal" className="min-h-0 flex-1">
          {documents.map((doc, index) => {
            const id = doc.documentId;

            return (
              <Fragment key={id}>
                {index > 0 && (
                  <Separator className="w-1 bg-base-300 transition-colors hover:bg-primary" />
                )}

                <Panel
                  id={id}
                  minSize="200px"
                  className="flex min-h-0 flex-col"
                >
                  <EditorPane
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
                </Panel>
              </Fragment>
            );
          })}
        </Group>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          <h1 className="text-4xl">Hello notepad</h1>
          <p className="opacity-60">Open a file with File → Open file...</p>
        </div>
      )}
    </main>
  );
}
