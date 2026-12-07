import type { DiagnosticError } from './DiagnosticError';
import type { Token } from './Token';
import type { Position } from './Position';
import { TextBuffer } from './TextBuffer';

export type EditorDocumentOptions = {
  filePath?: string | null;
  fileName?: string;
  // Not passed by anyone yet. PluginManager (#13) will set it from the file extension.
  languageId?: string;
  encoding?: string;
  text?: string;
};

/** One open file: its text plus the state of its tab. */
export class EditorDocument {
  readonly documentId = crypto.randomUUID();
  filePath: string | null;
  fileName: string;
  languageId: string;
  encoding: string;
  isDirty = false;
  revision = 0;
  errors: DiagnosticError[] = [];
  tokens: Token[] = [];
  textBuffer: TextBuffer;

  constructor(options: EditorDocumentOptions = {}) {
    this.filePath = options.filePath ?? null;
    this.fileName = options.fileName ?? 'Untitled';
    this.languageId = options.languageId ?? 'plaintext';
    this.encoding = options.encoding ?? 'utf-8';
    this.textBuffer = new TextBuffer(options.text);
  }

  insert(pos: Position, text: string): void {
    this.textBuffer.replace(pos, pos, text);
    this.markEdited();
  }

  delete(start: Position, end: Position): void {
    this.textBuffer.replace(start, end, '');
    this.markEdited();
  }

  markSaved(): void {
    this.isDirty = false;
  }

  setErrors(errors: DiagnosticError[]): void {
    this.errors = errors;
  }

  setTokens(tokens: Token[]): void {
    this.tokens = tokens;
  }

  private markEdited(): void {
    this.isDirty = true;
    this.revision++;
  }
}

/** File data sent from the main process to the UI. Must be plain data. */
export type OpenedFilePayload = {
  filePath: string;
  fileName: string;
  encoding: string;
  text: string;
};
