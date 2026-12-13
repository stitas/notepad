import { immerable } from 'immer';
import type { DiagnosticError } from './DiagnosticError';
import type { Token } from './Token';
import { TextBuffer } from './TextBuffer';
import { UndoManager } from './UndoManager';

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
  filePath: string | null;
  fileName: string;
  readonly languageId: string;
  readonly encoding: string;
  isDirty = false;
  revision = 0;
  lastSavedRevision = 0;
  readonly errors: DiagnosticError[] = [];
  readonly tokens: Token[] = [];
  readonly textBuffer: TextBuffer;
  readonly undoManager = new UndoManager();

  constructor(options: EditorDocumentOptions = {}) {
    this.documentId = options.documentId ?? crypto.randomUUID();
    this.filePath = options.filePath ?? null;
    this.fileName = options.fileName ?? 'Untitled';
    this.languageId = options.languageId ?? 'plaintext';
    this.encoding = options.encoding ?? 'utf-8';
    this.textBuffer = new TextBuffer(options.text);
  }

  edit(text: string): void {
    if (this.textBuffer.getText() === text) return;

    this.undoManager.record(this.textBuffer.getText(), text);
    this.updateText(text);
  }

  undo(): void {
    const text = this.undoManager.undo(this.textBuffer.getText());
    if (text !== undefined) this.updateText(text, false);
  }

  redo(): void {
    const text = this.undoManager.redo(this.textBuffer.getText());
    if (text !== undefined) this.updateText(text);
  }

  markSaved(savedRevision: number, filePath?: string, fileName?: string): void {
    if (filePath !== undefined) this.filePath = filePath;
    if (fileName !== undefined) this.fileName = fileName;
    this.lastSavedRevision = savedRevision;
    if (savedRevision === this.revision) this.isDirty = false;
  }

  private updateText(text: string, incrementRevision: boolean = true): void {
    this.textBuffer.setText(text);
    if (incrementRevision) this.revision++;
    else this.revision--;
    this.isDirty = this.revision !== this.lastSavedRevision;
  }
}
