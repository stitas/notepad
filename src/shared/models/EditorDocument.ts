import type { DiagnosticError } from './DiagnosticError';
import type { Token } from './Token';

export type EditorDocument = {
  id: string;
  filePath: string | null;
  fileName: string;
  languageId: string;
  isDirty: boolean;
  encoding: string;
  revision: number;
  textBuffer: string;
  errors: DiagnosticError[];
  tokens: Token[];
};

export type OpenedFilePayload = Pick<
  EditorDocument,
  'filePath' | 'fileName' | 'encoding' | 'textBuffer'
>;