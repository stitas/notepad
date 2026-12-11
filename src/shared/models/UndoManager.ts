import { diffChars } from 'diff';
import { immerable } from 'immer';
import { EditCommand } from './EditCommand';

/** Each stack entry groups all diffs from one editor change. */
export class UndoManager {
  [immerable] = true;

  private undoStack: EditCommand[][] = [];
  private redoStack: EditCommand[][] = [];

  record(oldText: string, newText: string): void {
    const commands: EditCommand[] = [];
    let position = 0;

    for (const change of diffChars(oldText, newText)) {
      if (change.added) {
        commands.push(new EditCommand(position, '', change.value));
        position += change.value.length;
      } else if (change.removed) {
        commands.push(new EditCommand(position, change.value, ''));
      } else {
        position += change.value.length;
      }
    }

    this.undoStack.push(commands);
    this.redoStack = [];
  }

  undo(text: string): string | undefined {
    const commands = this.undoStack.pop();
    if (!commands) return undefined;

    for (let i = commands.length - 1; i >= 0; i--) {
      text = commands[i].revert(text);
    }
    this.redoStack.push(commands);
    return text;
  }

  redo(text: string): string | undefined {
    const commands = this.redoStack.pop();
    if (!commands) return undefined;

    for (const command of commands) {
      text = command.apply(text);
    }
    this.undoStack.push(commands);
    return text;
  }
}
