import type { PluginScript } from '../ipc/plugins';
import type { DiagnosticError } from '../models/DiagnosticError';
import type { Token } from '../models/Token';
import { TOKEN_TYPES } from '../models/TokenType';
import type { LanguagePlugin } from './LanguagePlugin';
import { indexLines } from './positions';

let nextModuleId = 0;

export async function loadThirdPartyPlugin({
  manifest,
  source,
}: PluginScript): Promise<LanguagePlugin> {
  // Give every load a fresh module so reload resets the plugin's module state.
  const url = `data:text/javascript,${encodeURIComponent(source)}#${nextModuleId++}`;
  const { tokenize: tokenizeSource, validate: validateSource } = await import(
    url
  );
  if (
    typeof tokenizeSource !== 'function' ||
    typeof validateSource !== 'function'
  ) {
    throw new Error('Expected tokenize and validate function exports');
  }

  return {
    getManifest: () => manifest,

    tokenize(text: string): Token[] {
      return readResults<Token>(
        tokenizeSource(text),
        text,
        (token) =>
          token.startCol < token.endCol &&
          TOKEN_TYPES.includes(token.tokenType),
      ).toSorted((a, b) => a.line - b.line || a.startCol - b.startCol);
    },

    validate(text: string): DiagnosticError[] {
      return readResults<DiagnosticError>(
        validateSource(text),
        text,
        (error) =>
          typeof error.message === 'string' &&
          typeof error.suggestion === 'string' &&
          (error.severity === 'error' || error.severity === 'warning') &&
          (error.errorType === 'syntax' || error.errorType === 'punctuation'),
      );
    },
  };
}

function readResults<T extends Token | DiagnosticError>(
  value: unknown,
  text: string,
  isValid: (item: T) => boolean,
): T[] {
  if (!Array.isArray(value)) throw new Error('Expected an array of results');
  // Plugin results use the editor's zero-based positions.
  const { starts, ends } = indexLines(text);
  for (const item of value) {
    if (!item || typeof item !== 'object')
      throw new Error('Expected a result object');
    const { line, startCol, endCol } = item;
    if (
      !Number.isInteger(line) ||
      line < 0 ||
      line >= starts.length ||
      !Number.isInteger(startCol) ||
      startCol < 0 ||
      !Number.isInteger(endCol) ||
      endCol < startCol ||
      endCol > ends[line] - starts[line] ||
      !isValid(item)
    ) {
      throw new Error('Invalid plugin result');
    }
  }
  return value;
}
