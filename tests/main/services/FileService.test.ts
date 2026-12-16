import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import {
  detectLineEnding,
  FileService,
  FileServiceError,
} from '../../../src/main/services/FileService';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';

let dir: string;
const service = new FileService();

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'notepad-file-service-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const expectFileError = async (promise: Promise<unknown>, code: string) => {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(FileServiceError);
  expect((error as FileServiceError).code).toBe(code);
};

test('writes text and reads it back', async () => {
  const filePath = path.join(dir, 'note.txt');

  await service.write(filePath, 'hello\nwörld ✓\n');

  expect((await service.read(filePath)).text).toBe('hello\nwörld ✓\n');
  expect(await readFile(filePath, 'utf-8')).toBe('hello\nwörld ✓\n');
});

test('reading strips a UTF-8 byte order mark and records it', async () => {
  const filePath = path.join(dir, 'bom.txt');
  await writeFile(filePath, Buffer.from([0xef, 0xbb, 0xbf, 0x68, 0x69]));

  expect(await service.read(filePath)).toEqual({
    text: 'hi',
    lineEnding: 'lf',
    hasBom: true,
  });
});

test('the first line break decides the line ending', () => {
  expect(detectLineEnding('a\r\nb\nc')).toBe('crlf');
  expect(detectLineEnding('a\nb\r\nc')).toBe('lf');
  expect(detectLineEnding('\nb')).toBe('lf');
  expect(detectLineEnding('no break')).toBe('lf');
});

// Opens the file like the app does and saves it back without edits.
const openAndSave = async (filePath: string) => {
  const doc = new EditorDocument(await service.read(filePath));
  await service.write(filePath, doc.getFileText());
};

test('saving an unedited file keeps its CRLF line endings and BOM', async () => {
  const filePath = path.join(dir, 'windows.txt');
  const original = Buffer.from('\uFEFFfirst\r\nsecond\r\n', 'utf-8');
  await writeFile(filePath, original);

  await openAndSave(filePath);

  expect(await readFile(filePath)).toEqual(original);
});

test('mixed line endings are saved with the detected one', async () => {
  const filePath = path.join(dir, 'mixed.txt');
  await writeFile(filePath, 'a\r\nb\nc\r\n');

  await openAndSave(filePath);

  expect(await readFile(filePath, 'utf-8')).toBe('a\r\nb\r\nc\r\n');
});

test('reading a missing file fails with NOT_FOUND', async () => {
  await expectFileError(
    service.read(path.join(dir, 'missing.txt')),
    'NOT_FOUND',
  );
});

test('reading a directory fails with IS_DIRECTORY', async () => {
  await expectFileError(service.read(dir), 'IS_DIRECTORY');
});

test('reading invalid UTF-8 fails with NOT_UTF8', async () => {
  const filePath = path.join(dir, 'binary.bin');
  await writeFile(filePath, Buffer.from([0xff, 0xfe, 0xfd]));

  await expectFileError(service.read(filePath), 'NOT_UTF8');
});

test('writing into a missing folder fails with NOT_FOUND', async () => {
  await expectFileError(
    service.write(path.join(dir, 'no-such-dir', 'note.txt'), 'text'),
    'NOT_FOUND',
  );
});

test('writing to a directory fails with IS_DIRECTORY', async () => {
  await expectFileError(service.write(dir, 'text'), 'IS_DIRECTORY');
});
