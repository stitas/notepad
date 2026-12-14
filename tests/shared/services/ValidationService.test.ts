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
  const onValidated = vi.fn();

  service.requestValidation(document, onValidated);
  manager.setEnabled('json', false);
  service.requestValidation(document, onValidated);
  vi.runAllTimers();

  expect(onValidated.mock.calls).toEqual([[[], [], 'plaintext']]);
});
