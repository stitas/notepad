export type EditRange = {
  start: number;
  oldEnd: number;
  newEnd: number;
};

export function findEditRange(oldText: string, newText: string): EditRange {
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

  return { start, oldEnd, newEnd };
}

export class EditCommand {
  constructor(
    private readonly position: number,
    private readonly oldText: string,
    private readonly newText: string,
  ) {}

  apply(text: string): string {
    return (
      text.slice(0, this.position) +
      this.newText +
      text.slice(this.position + this.oldText.length)
    );
  }

  revert(text: string): string {
    return (
      text.slice(0, this.position) +
      this.oldText +
      text.slice(this.position + this.newText.length)
    );
  }
}
