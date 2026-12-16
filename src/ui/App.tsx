import { Fragment, useRef, useState } from 'react';
import type { DiagnosticError } from '../shared/models/DiagnosticError';
import { Group, Panel, Separator } from 'react-resizable-panels';
import {
  selectValidationNotification,
  validationNotificationDismissed,
} from '../shared/store/editor/editorSlice';
import EditorPane from './components/EditorPane';
import MarkdownPreviewPanel from './components/MarkdownPreviewPanel';
import PluginDialog from './components/PluginDialog';
import SettingsDialog from './components/SettingsDialog';
import { useAppDispatch, useAppSelector } from './hooks/store';
import { useEditorSession } from './hooks/useEditorSession';
import { useSettings } from './settings/SettingsContext';

const countErrors = (
  errors: DiagnosticError[],
  errorType: DiagnosticError['errorType'],
) => errors.filter((error) => error.errorType === errorType).length;

export default function App() {
  const pluginDialog = useRef<HTMLDialogElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const dispatch = useAppDispatch();
  const validationNotification = useAppSelector(selectValidationNotification);
  const { validationEnabled } = useSettings().settings;
  const {
    documents,
    previewDocumentIds,
    togglePreview,
    activeDocument,
    setActiveDocument,
    editDocument,
    saveDocument,
    moveDocument,
    closeDocument,
  } = useEditorSession(
    () => pluginDialog.current?.showModal(),
    () => setSettingsOpen(true),
  );

  return (
    <main className="flex h-screen flex-col overflow-hidden bg-base-100 text-base-content">
      <PluginDialog ref={pluginDialog} />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      {validationNotification && (
        <div className="alert alert-warning shrink-0">
          <p className="min-w-0 wrap-anywhere">{validationNotification}</p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => dispatch(validationNotificationDismissed())}
          >
            Dismiss
          </button>
        </div>
      )}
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

                {previewDocumentIds.includes(id) && (
                  <>
                    <Separator className="w-1 bg-base-300 transition-colors hover:bg-primary" />

                    <Panel
                      id={`${id}-preview`}
                      minSize="200px"
                      className="flex min-h-0 flex-col"
                    >
                      <MarkdownPreviewPanel
                        fileName={doc.fileName}
                        text={doc.textBuffer.getText()}
                        onSelect={() => setActiveDocument(id)}
                        onClose={() => togglePreview(id)}
                      />
                    </Panel>
                  </>
                )}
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
      {/* Only files a plugin validates, e.g. not .txt. The language is
          known once the file is first validated. */}
      {activeDocument &&
        validationEnabled &&
        activeDocument.languageId !== 'plaintext' && (
          <footer className="flex shrink-0 gap-4 border-t border-base-300 px-3 py-1 text-sm">
            <span>
              Syntax errors: {countErrors(activeDocument.errors, 'syntax')}
            </span>
            <span>
              Punctuation errors:{' '}
              {countErrors(activeDocument.errors, 'punctuation')}
            </span>
          </footer>
        )}
    </main>
  );
}
