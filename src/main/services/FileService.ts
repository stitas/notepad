import { readFile, writeFile } from 'node:fs/promises';
import type { FileErrorCode, LineEnding } from '../../shared/ipc/files';

/** A file operation failed; `code` says why. */
export class FileServiceError extends Error {
  constructor(
    readonly code: FileErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'FileServiceError';
  }
}

const NODE_ERROR_CODES: Record<string, FileErrorCode> = {
  ENOENT: 'NOT_FOUND',
  EACCES: 'PERMISSION',
  EPERM: 'PERMISSION',
  EISDIR: 'IS_DIRECTORY',
};

const toFileServiceError = (error: unknown, filePath: string) => {
  if (error instanceof FileServiceError) return error;
  const nodeCode = (error as NodeJS.ErrnoException)?.code;
  const code = (nodeCode ? NODE_ERROR_CODES[nodeCode] : undefined) ?? 'UNKNOWN';
  const reason = error instanceof Error ? error.message : String(error);
  return new FileServiceError(code, `${filePath}: ${reason}`);
};

const BOM = '﻿';

/** A file's text, with the BOM removed, and the format to save it back in. */
export type TextFile = {
  text: string;
  lineEnding: LineEnding;
  hasBom: boolean;
};

/** The first line break in `text` decides; files without one get `lf`. */
export const detectLineEnding = (text: string): LineEnding => {
  const index = text.indexOf('\n');
  return index > 0 && text[index - 1] === '\r' ? 'crlf' : 'lf';
};

/** Reads and writes UTF-8 text files. Runs in the main process only. */
export class FileService {
  async read(filePath: string): Promise<TextFile> {
    let bytes: Buffer;
    try {
      bytes = await readFile(filePath);
    } catch (error) {
      throw toFileServiceError(error, filePath);
    }

    let text: string;
    try {
      // `fatal` makes invalid UTF-8 throw instead of turning into U+FFFD.
      // `ignoreBOM` keeps a leading BOM in the text so we can record it.
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
        bytes,
      );
    } catch {
      throw new FileServiceError(
        'NOT_UTF8',
        `${filePath}: file is not valid UTF-8 text`,
      );
    }

    const hasBom = text.startsWith(BOM);
    if (hasBom) text = text.slice(BOM.length);
    return { text, lineEnding: detectLineEnding(text), hasBom };
  }

  async write(filePath: string, text: string): Promise<void> {
    try {
      await writeFile(filePath, text, 'utf-8');
    } catch (error) {
      throw toFileServiceError(error, filePath);
    }
  }
}
