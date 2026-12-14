import { immerable } from 'immer';
import { EditCommand, findEditRange, type EditRange } from './EditCommand';

/** Each stack entry replaces one continuous range from an editor change. */
export class UndoManager {
  [immerable] = true;

  private undoStack: EditCommand[] = [];
  private redoStack: EditCommand[] = [];

  record(
    oldText: string,
    newText: string,
    { start, oldEnd, newEnd }: EditRange = findEditRange(oldText, newText),
  ): void {
    this.undoStack.push(
      new EditCommand(
        start,
        oldText.slice(start, oldEnd),
        newText.slice(start, newEnd),
      ),
    );
    this.redoStack = [];
  }

  undo(text: string): string | undefined {
    const command = this.undoStack.pop();
    if (!command) return undefined;

    this.redoStack.push(command);
    return command.revert(text);
  }

  redo(text: string): string | undefined {
    const command = this.redoStack.pop();
    if (!command) return undefined;

    this.undoStack.push(command);
    return command.apply(text);
  }
}
