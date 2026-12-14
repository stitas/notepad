import type { EditorDocument } from '../../models/EditorDocument';
import type { ValidationService } from '../../services/ValidationService';
import { selectPlugins } from '../plugins/pluginsSlice';
import type { AppStore } from '../store';
import { documentValidated, selectDocuments } from './editorSlice';

export function registerValidationListener(
  store: AppStore,
  validationService: ValidationService,
) {
  function validate(doc: EditorDocument) {
    const { documentId } = doc;
    validationService.requestValidation(doc, (tokens, errors, languageId) => {
      store.dispatch(
        documentValidated({ documentId, tokens, errors, languageId }),
      );
    });
  }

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

      validate(doc);
    }

    // Cancel validation for closed documents.
    for (const documentId of previousById.keys()) {
      validationService.cancelPending(documentId);
    }
    previousDocuments = documents;
    previousPlugins = plugins;
  });
}
