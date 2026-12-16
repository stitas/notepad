import { immerable } from 'immer';
import { BOM, type LineEnding } from '../ipc/files';
import type { DiagnosticError } from './DiagnosticError';
import { findEditRange } from './EditCommand';
import { remapRanges } from './remapRanges';
import type { Token } from './Token';
import { TextBuffer } from './TextBuffer';
import { UndoManager } from './UndoManager';

type EditorDocumentOptions = {
  documentId?: string;
  filePath?: string | null;
  fileName?: string;
  languageId?: string;
  encoding?: string;
  text?: string;
  lineEnding?: LineEnding;
  hasBom?: boolean;
};

export type TextSelection = { start: number; end: number };

/** One open file. Run mutating methods inside Redux reducers once stored. */
export class EditorDocument {
  [immerable] = true;

  readonly documentId: string;
  filePath: string | null;
  fileName: string;
  languageId: string;
  readonly encoding: string;
  readonly lineEnding: LineEnding;
  readonly hasBom: boolean;
  isDirty = false;
  revision = 0;
  lastSavedRevision = 0;
  errors: DiagnosticError[] = [];
  tokens: Token[] = [];
  /** The text the last undo or redo changed, for the editor to select. */
  selection: TextSelection | null = null;
  readonly textBuffer: TextBuffer;
  readonly undoManager = new UndoManager();

  constructor(options: EditorDocumentOptions = {}) {
    this.documentId = options.documentId ?? crypto.randomUUID();
    this.filePath = options.filePath ?? null;
    this.fileName = options.fileName ?? 'Untitled';
    this.languageId = options.languageId ?? 'plaintext';
    this.encoding = options.encoding ?? 'utf-8';
    this.lineEnding = options.lineEnding ?? 'lf';
    this.hasBom = options.hasBom ?? false;
    this.textBuffer = new TextBuffer(options.text);
  }

  /** The text as it goes to disk, with the file's line endings and BOM. */
  getFileText(): string {
    const lineBreak = this.lineEnding === 'crlf' ? '\r\n' : '\n';
    const bom = this.hasBom ? BOM : '';
    return bom + this.textBuffer.getText(lineBreak);
  }

  edit(text: string): void {
    this.updateText(this.textBuffer.getText(), text, 'edit');
  }

  undo(): void {
    const previousText = this.textBuffer.getText();
    const text = this.undoManager.undo(previousText);
    if (text !== undefined) this.updateText(previousText, text, 'undo');
  }

  redo(): void {
    const previousText = this.textBuffer.getText();
    const text = this.undoManager.redo(previousText);
    if (text !== undefined) this.updateText(previousText, text, 'redo');
  }

  markSaved(savedRevision: number, filePath?: string, fileName?: string): void {
    if (filePath !== undefined) this.filePath = filePath;
    if (fileName !== undefined) this.fileName = fileName;
    this.lastSavedRevision = savedRevision;
    if (savedRevision === this.revision) this.isDirty = false;
  }

  private updateText(
    previousText: string,
    text: string,
    operation: 'edit' | 'undo' | 'redo',
  ): void {
    if (previousText === text) return;
    this.textBuffer.setText(text);
    const updatedText = this.textBuffer.getText();
    if (previousText === updatedText) return;

    const range = findEditRange(previousText, updatedText);
    if (operation === 'edit') {
      this.undoManager.record(previousText, updatedText, range);
      this.selection = null;
    } else {
      this.selection = { start: range.start, end: range.newEnd };
    }
    if (this.tokens.length > 0 || this.errors.length > 0) {
      this.tokens = remapRanges(this.tokens, previousText, updatedText, range);
      this.errors = remapRanges(this.errors, previousText, updatedText, range);
    }

    this.revision += operation === 'undo' ? -1 : 1;
    this.isDirty = this.revision !== this.lastSavedRevision;
  }
}
