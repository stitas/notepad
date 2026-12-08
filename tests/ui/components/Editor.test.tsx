// @vitest-environment jsdom

import { act, useSyncExternalStore } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { EditorSession } from '../../../src/shared/models/EditorSession';
import Editor from '../../../src/ui/components/Editor';

function SessionEditor({ session }: { session: EditorSession }) {
  const { documents, activeDocumentId } = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
  );
  const doc = documents.find((doc) => doc.documentId === activeDocumentId);

  return doc ? (
    <Editor doc={doc} onChange={(text) => session.edit(doc.documentId, text)} />
  ) : null;
}

let container: HTMLDivElement;
let root: Root;
let session: EditorSession;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  session = new EditorSession();
  session.open({
    filePath: '/first.txt',
    fileName: 'first.txt',
    encoding: 'utf-8',
    text: 'first',
  });
  session.open({
    filePath: '/second.txt',
    fileName: 'second.txt',
    encoding: 'utf-8',
    text: 'second',
  });
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

test('switching documents displays their own text and edits only the selected document', async () => {
  const [first, second] = session.getSnapshot().documents;
  await act(() => root.render(<SessionEditor session={session} />));
  const textarea = container.querySelector('textarea')!;
  expect(textarea.value).toBe('second');

  await act(() => session.setActive(first.documentId));
  expect(textarea.value).toBe('first');

  await act(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    setValue.call(textarea, 'first edited');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(first.textBuffer.getText()).toBe('first edited');
  expect(second.textBuffer.getText()).toBe('second');

  await act(() => session.setActive(second.documentId));
  expect(textarea.value).toBe('second');
  await act(() => session.setActive(first.documentId));
  expect(textarea.value).toBe('first edited');
});

test('session edits update the displayed text', async () => {
  const { activeDocumentId } = session.getSnapshot();
  await act(() => root.render(<SessionEditor session={session} />));

  await act(() => session.edit(activeDocumentId!, 'updated externally'));

  expect(container.querySelector('textarea')!.value).toBe('updated externally');
});
