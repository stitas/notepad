import type { EditorDocument } from '../../models/EditorDocument';

export interface EditorSessionState {
  documents: EditorDocument[];
  activeDocumentId: string | null;
  validationNotification: string | null;
}
