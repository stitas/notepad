import type { PayloadAction } from '@reduxjs/toolkit';
import type { Draft } from 'immer';
import type { DiagnosticError } from '../../../models/DiagnosticError';
import type { Token } from '../../../models/Token';
import type { EditorSessionState } from '../types';

type DocumentValidatedPayload = {
  documentId: string;
  revision: number;
  tokens: Token[];
  errors: DiagnosticError[];
  languageId: string;
};

export function handleDocumentValidated(
  state: Draft<EditorSessionState>,
  { payload }: PayloadAction<DocumentValidatedPayload>,
) {
  const { documentId, revision, tokens, errors, languageId } = payload;
  const document = state.documents.find((doc) => doc.documentId === documentId);
  if (document?.revision !== revision) return;

  document.tokens = tokens;
  document.errors = errors;
  document.languageId = languageId;
}
