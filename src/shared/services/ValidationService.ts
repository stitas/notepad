import type { DiagnosticError } from '../models/DiagnosticError';
import type { EditorDocument } from '../models/EditorDocument';
import type { Token } from '../models/Token';
import type { PluginManager } from '../plugins/PluginManager';

const VALIDATION_DELAY_MS = 300;

export interface ValidationListener {
  onValidated(
    documentId: string,
    revision: number,
    errors: DiagnosticError[],
    tokens: Token[],
    languageId: string,
  ): void;
  onValidationFailed(documentId: string, reason: string): void;
}

export class ValidationService {
  private readonly pending = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private readonly pluginManager: PluginManager) {}

  requestValidation(
    document: EditorDocument,
    listener: ValidationListener,
  ): void {
    const { documentId, revision, fileName, textBuffer } = document;
    this.cancelPending(documentId);

    const plugin = this.pluginManager.getPluginForFile(fileName);
    if (
      !plugin &&
      document.tokens.length === 0 &&
      document.errors.length === 0 &&
      document.languageId === 'plaintext'
    ) {
      return;
    }

    const text = textBuffer.getText();
    const timer = setTimeout(() => {
      this.pending.delete(documentId);
      let tokens: Token[];
      let errors: DiagnosticError[];
      try {
        tokens = plugin?.tokenize(text) ?? [];
        errors = plugin?.validate(text) ?? [];
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        listener.onValidationFailed(documentId, reason);
        return;
      }

      listener.onValidated(
        documentId,
        revision,
        errors,
        tokens,
        plugin?.getManifest().languageIds[0] ?? 'plaintext',
      );
    }, VALIDATION_DELAY_MS);

    this.pending.set(documentId, timer);
  }

  cancelPending(documentId: string): void {
    clearTimeout(this.pending.get(documentId));
    this.pending.delete(documentId);
  }
}
