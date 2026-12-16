import type {
  ValidationListener,
  ValidationService,
} from '../../services/ValidationService';
import { selectPlugins } from '../plugins/pluginsSlice';
import type { AppStore } from '../store';
import {
  documentValidated,
  documentValidationFailed,
  selectDocuments,
} from './editorSlice';

export function registerValidationListener(
  store: AppStore,
  validationService: ValidationService,
) {
  const listener: ValidationListener = {
    onValidated(documentId, revision, errors, tokens, languageId) {
      store.dispatch(
        documentValidated({ documentId, revision, errors, tokens, languageId }),
      );
    },
    onValidationFailed(documentId, reason) {
      store.dispatch(documentValidationFailed({ documentId, reason }));
    },
  };

  let previousDocuments = selectDocuments(store.getState());
  let previousPlugins = selectPlugins(store.getState());
  store.subscribe(() => {
    const state = store.getState();
    const documents = selectDocuments(state);
    const plugins = selectPlugins(state);
    const pluginsChanged = plugins !== previousPlugins;
    if (!pluginsChanged && documents === previousDocuments) return;

    const previousById = new Map(
      previousDocuments.map((doc) => [doc.documentId, doc]),
    );
    for (const doc of documents) {
      const { documentId, textBuffer, fileName } = doc;
      const previous = previousById.get(documentId);
      previousById.delete(documentId);

      if (
        !pluginsChanged &&
        previous?.textBuffer === textBuffer &&
        previous.fileName === fileName
      ) {
        continue;
      }

      validationService.requestValidation(doc, listener);
    }

    // Cancel validation for closed documents.
    for (const documentId of previousById.keys()) {
      validationService.cancelPending(documentId);
    }
    previousDocuments = documents;
    previousPlugins = plugins;
  });
}
