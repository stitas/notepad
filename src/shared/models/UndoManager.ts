import { immerable } from 'immer';
import { EditCommand } from './EditCommand';

/** Each stack entry replaces one continuous range from an editor change. */
export class UndoManager {
  [immerable] = true;

  private undoStack: EditCommand[] = [];
  private redoStack: EditCommand[] = [];

  record(oldText: string, newText: string): void {
    let start = 0;
    const sharedLength = Math.min(oldText.length, newText.length);
    while (start < sharedLength && oldText[start] === newText[start]) {
      start++;
    }

    let oldEnd = oldText.length;
    let newEnd = newText.length;
    while (
      oldEnd > start &&
      newEnd > start &&
      oldText[oldEnd - 1] === newText[newEnd - 1]
    ) {
      oldEnd--;
      newEnd--;
    }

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
