import { JsonPlugin } from '../plugins/json/JsonPlugin';
import { MarkdownPlugin } from '../plugins/markdown/MarkdownPlugin';
import { JsPlugin } from '../plugins/javascript/JsPlugin';
import { PluginManager } from '../plugins/PluginManager';
import { ValidationService } from '../services/ValidationService';
import { documentValidated, selectDocuments } from './editor/editorSlice';
import type { AppStore } from './store';

export function registerPlugins(store: AppStore): void {
  const validationService = createValidationService();
  registerValidationListener(store, validationService);
}

function createValidationService(): ValidationService {
  const pluginManager = new PluginManager();
  pluginManager.registerPlugin(new JsonPlugin());
  pluginManager.registerPlugin(new MarkdownPlugin());
  pluginManager.registerPlugin(new JsPlugin());
  return new ValidationService(pluginManager);
}

function registerValidationListener(
  store: AppStore,
  validationService: ValidationService,
): void {
  let previousDocuments = selectDocuments(store.getState());
  store.subscribe(() => {
    const documents = selectDocuments(store.getState());
    if (documents === previousDocuments) return;

    const previousById = new Map(
      previousDocuments.map((doc) => [doc.documentId, doc]),
    );
    for (const doc of documents) {
      const { documentId, textBuffer, fileName } = doc;
      const previous = previousById.get(documentId);
      previousById.delete(documentId);

      if (
        previous?.textBuffer === textBuffer &&
        previous.fileName === fileName
      ) {
        continue;
      }

      validationService.requestValidation(doc, (tokens, errors) => {
        // Get latest state because validation takes time
        const current = selectDocuments(store.getState()).find(
          (document) => document.documentId === documentId,
        );
        if (
          current?.textBuffer === textBuffer &&
          current.fileName === fileName
        ) {
          store.dispatch(documentValidated({ documentId, tokens, errors }));
        }
      });
    }

    // Cancel validation for closed documents
    for (const documentId of previousById.keys()) {
      validationService.cancelPending(documentId);
    }
    previousDocuments = documents;
  });
}
