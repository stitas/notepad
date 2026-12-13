import { readFile, writeFile } from 'node:fs/promises';
import type { FileErrorCode } from '../../shared/ipc/files';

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

/** Reads and writes UTF-8 text files. Runs in the main process only. */
export class FileService {
  async read(filePath: string): Promise<string> {
    let bytes: Buffer;
    try {
      bytes = await readFile(filePath);
    } catch (error) {
      throw toFileServiceError(error, filePath);
    }

    try {
      // `fatal` makes invalid UTF-8 throw instead of turning into U+FFFD.
      // TextDecoder also drops a leading UTF-8 BOM, so saving writes it back
      // without one.
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      throw new FileServiceError(
        'NOT_UTF8',
        `${filePath}: file is not valid UTF-8 text`,
      );
    }
  }

  async write(filePath: string, text: string): Promise<void> {
    try {
      await writeFile(filePath, text, 'utf-8');
    } catch (error) {
      throw toFileServiceError(error, filePath);
    }
  }
}
