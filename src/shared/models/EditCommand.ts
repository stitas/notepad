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
