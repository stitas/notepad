import { expect, test } from 'vitest';
import { loadThirdPartyPlugin } from '../../../src/shared/plugins/ThirdPartyPlugin';

const manifest = {
  pluginId: 'example',
  name: 'Example',
  version: '1.0.0',
  languageIds: ['example'],
  fileExtensions: ['.example'],
  entryPoint: 'plugin.js',
};

test('calls both exports and loads fresh module state on reload', async () => {
  const source = `
    let runs = 0;
    export function tokenize(text) {
      return [{ line: 0, startCol: 0, endCol: text.length, tokenType: 'keyword' }];
    }
    export function validate(text) {
      return [{ line: 0, startCol: 0, endCol: text.length, message: String(++runs),
        suggestion: '', severity: 'warning', errorType: 'syntax' }];
    }
  `;

  const plugin = await loadThirdPartyPlugin({ manifest, source });
  expect(plugin.tokenize('abc')).toEqual([
    { line: 0, startCol: 0, endCol: 3, tokenType: 'keyword' },
  ]);
  expect(plugin.validate('abc')).toEqual([
    {
      line: 0,
      startCol: 0,
      endCol: 3,
      message: '1',
      suggestion: '',
      severity: 'warning',
      errorType: 'syntax',
    },
  ]);
  expect(plugin.validate('abc')).toMatchObject([{ message: '2' }]);

  const reloaded = await loadThirdPartyPlugin({ manifest, source });
  expect(reloaded.validate('abc')).toMatchObject([{ message: '1' }]);
});
