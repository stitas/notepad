import type { DiagnosticError } from '../models/DiagnosticError';
import type { EditorDocument } from '../models/EditorDocument';
import type { Token } from '../models/Token';
import type { PluginManager } from '../plugins/PluginManager';

const VALIDATION_DELAY_MS = 300;

export class ValidationService {
  private readonly pending = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private readonly pluginManager: PluginManager) {}

  requestValidation(
    document: EditorDocument,
    onValidated: (tokens: Token[], errors: DiagnosticError[]) => void,
  ): void {
    const { documentId, fileName, textBuffer } = document;
    this.cancelPending(documentId);

    const plugin = this.pluginManager.getPluginForFile(fileName);
    if (
      !plugin &&
      document.tokens.length === 0 &&
      document.errors.length === 0
    ) {
      return;
    }

    const text = textBuffer.getText();
    const timer = setTimeout(() => {
      this.pending.delete(documentId);
      const tokens = plugin?.tokenize(text) ?? [];
      const errors = plugin?.validate(text) ?? [];
      onValidated(tokens, errors);
    }, VALIDATION_DELAY_MS);

    this.pending.set(documentId, timer);
  }

  cancelPending(documentId: string): void {
    clearTimeout(this.pending.get(documentId));
    this.pending.delete(documentId);
  }
}
