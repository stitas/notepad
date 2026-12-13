import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import {
  FileService,
  FileServiceError,
} from '../../../src/main/services/FileService';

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

  expect(await service.read(filePath)).toBe('hello\nwörld ✓\n');
  expect(await readFile(filePath, 'utf-8')).toBe('hello\nwörld ✓\n');
});

test('reading drops a UTF-8 byte order mark', async () => {
  const filePath = path.join(dir, 'bom.txt');
  await writeFile(filePath, Buffer.from([0xef, 0xbb, 0xbf, 0x68, 0x69]));

  expect(await service.read(filePath)).toBe('hi');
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
