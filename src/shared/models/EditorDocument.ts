import { immerable } from 'immer';
import type { DiagnosticError } from './DiagnosticError';
import type { Token } from './Token';
import { TextBuffer } from './TextBuffer';

type EditorDocumentOptions = {
  documentId?: string;
  filePath?: string | null;
  fileName?: string;
  // Not passed by anyone yet. PluginManager (#13) will set it from the file extension.
  languageId?: string;
  encoding?: string;
  text?: string;
};

/** One open file. Run mutating methods inside Redux reducers once stored. */
export class EditorDocument {
  [immerable] = true;

  readonly documentId: string;
  readonly filePath: string | null;
  readonly fileName: string;
  readonly languageId: string;
  readonly encoding: string;
  isDirty = false;
  revision = 0;
  readonly errors: DiagnosticError[] = [];
  readonly tokens: Token[] = [];
  readonly textBuffer: TextBuffer;

  constructor(options: EditorDocumentOptions = {}) {
    this.documentId = options.documentId ?? crypto.randomUUID();
    this.filePath = options.filePath ?? null;
    this.fileName = options.fileName ?? 'Untitled';
    this.languageId = options.languageId ?? 'plaintext';
    this.encoding = options.encoding ?? 'utf-8';
    this.textBuffer = new TextBuffer(options.text);
  }

  edit(text: string): void {
    this.textBuffer.setText(text);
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
