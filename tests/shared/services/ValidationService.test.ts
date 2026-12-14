import { afterEach, expect, test, vi } from 'vitest';
import { EditorDocument } from '../../../src/shared/models/EditorDocument';
import { JsonPlugin } from '../../../src/shared/plugins/json/JsonPlugin';
import { PluginManager } from '../../../src/shared/plugins/PluginManager';
import { ValidationService } from '../../../src/shared/services/ValidationService';

afterEach(() => {
  vi.useRealTimers();
});

test('disabling a plugin cancels scheduled highlighting and clears its tokens', () => {
  vi.useFakeTimers();
  const manager = new PluginManager();
  const json = new JsonPlugin();
  manager.registerPlugin(json);
  const service = new ValidationService(manager);
  const document = new EditorDocument({
    fileName: 'example.json',
    languageId: 'json',
    text: '{}',
  });
  document.tokens = json.tokenize('{}');
  const listener = { onValidated: vi.fn(), onValidationFailed: vi.fn() };

  service.requestValidation(document, listener);
  manager.setEnabled('json', false);
  service.requestValidation(document, listener);
  vi.runAllTimers();

  expect(listener.onValidated.mock.calls).toEqual([
    [document.documentId, document.revision, [], [], 'plaintext'],
  ]);
});

test.each(['tokenize', 'validate'] as const)(
  'reports a failure from %s to the listener after the debounce',
  (method) => {
    vi.useFakeTimers();
    const manager = new PluginManager();
    const json = new JsonPlugin();
    vi.spyOn(json, method).mockImplementation(() => {
      throw new Error('Plugin failed');
    });
    manager.registerPlugin(json);
    const service = new ValidationService(manager);
    const document = new EditorDocument({ fileName: 'example.json' });
    const listener = { onValidated: vi.fn(), onValidationFailed: vi.fn() };

    service.requestValidation(document, listener);
    vi.advanceTimersByTime(299);
    expect(listener.onValidationFailed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);

    expect(listener.onValidationFailed).toHaveBeenCalledExactlyOnceWith(
      document.documentId,
      'Plugin failed',
    );
    expect(listener.onValidated).not.toHaveBeenCalled();
  },
);

test('a bug in onValidated propagates without reporting a plugin failure', () => {
  vi.useFakeTimers();
  const manager = new PluginManager();
  manager.registerPlugin(new JsonPlugin());
  const service = new ValidationService(manager);
  const document = new EditorDocument({ fileName: 'example.json' });
  const error = new Error('Redux failed');
  const listener = {
    onValidated: () => {
      throw error;
    },
    onValidationFailed: vi.fn(),
  };

  service.requestValidation(document, listener);

  expect(() => vi.runAllTimers()).toThrow(error);
  expect(listener.onValidationFailed).not.toHaveBeenCalled();
});
