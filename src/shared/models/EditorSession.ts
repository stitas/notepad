import { Stateful } from '../base/Stateful';
import { EditorDocument, OpenedFilePayload } from './EditorDocument';

export interface EditorSessionState {
  documents: readonly EditorDocument[];
  activeDocumentId: string | null;
}

export class EditorSession extends Stateful<EditorSessionState> {
  constructor() {
    super({
      documents: [],
      activeDocumentId: null,
    });
  }

  open(file: OpenedFilePayload): void {
    const { documents } = this.getSnapshot();

    const existingDocument = documents.find(
      (doc) => doc.filePath === file.filePath,
    );
    if (existingDocument) {
      this.setActive(existingDocument.documentId);
      return;
    }

    const newDocument = new EditorDocument(file);

    this.setState({
      documents: [...documents, newDocument],
      activeDocumentId: newDocument.documentId,
    });
  }

  setActive(documentId: string) {
    this.setState({
      activeDocumentId: documentId,
    });
  }

  edit(documentId: string, text: string): void {
    const { documents } = this.getSnapshot();
    const document = documents.find((doc) => doc.documentId === documentId);
    if (!document) return;

    document.edit(text);
    this.setState({ documents: [...documents] });
  }
}

export const editorSession = new EditorSession();
