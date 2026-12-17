import type { OpenedFilePayload } from '../../src/shared/ipc/files';

/** A UTF-8, LF file at `/<fileName>`, as the file API returns it when opened. */
export const openedFile = (
  fileName: string,
  text = '',
  overrides: Partial<OpenedFilePayload> = {},
): OpenedFilePayload => ({
  filePath: `/${fileName}`,
  fileName,
  encoding: 'utf-8',
  lineEnding: 'lf',
  hasBom: false,
  text,
  ...overrides,
});
