import type { PayloadAction } from '@reduxjs/toolkit';
import type { Draft } from 'immer';
import { EditorDocument } from '../../../models/EditorDocument';
import type { EditorSessionState } from '../types';

type DocumentCreatedPayload = { documentId: string };

export function prepareDocumentCreated() {
  return { payload: { documentId: crypto.randomUUID() } };
}

// "Untitled", then "Untitled 2", and so on: the first name no open document has.
function nextUntitledName(documents: { fileName: string }[]): string {
  const names = new Set(documents.map((doc) => doc.fileName));
  let name = 'Untitled';
  for (let number = 2; names.has(name); number++) {
    name = `Untitled ${number}`;
  }
  return name;
}

export function handleDocumentCreated(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentCreatedPayload>,
) {
  const { documentId } = payload;
  const fileName = nextUntitledName(state.documents);
  state.documents.push(new EditorDocument({ documentId, fileName }));
  state.activeDocumentId = documentId;
}
