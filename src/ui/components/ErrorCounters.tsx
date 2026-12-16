import type { DiagnosticError } from '../../shared/models/DiagnosticError';
import type { EditorDocument } from '../../shared/models/EditorDocument';
import { useSettings } from '../settings/SettingsContext';

const countErrors = (
  errors: DiagnosticError[],
  errorType: DiagnosticError['errorType'],
) => errors.filter((error) => error.errorType === errorType).length;

// Footer with the active document's error counts. Hidden when validation is
// off, and for files no plugin validates, e.g. .txt: their language stays
// 'plaintext' after the first validation.
export default function ErrorCounters({ doc }: { doc?: EditorDocument }) {
  const { validationEnabled } = useSettings().settings;
  if (!doc || !validationEnabled || doc.languageId === 'plaintext') {
    return null;
  }

  return (
    <footer className="flex shrink-0 gap-4 border-t border-base-300 px-3 py-1 text-sm">
      <span>Syntax errors: {countErrors(doc.errors, 'syntax')}</span>
      <span>Punctuation errors: {countErrors(doc.errors, 'punctuation')}</span>
    </footer>
  );
}
