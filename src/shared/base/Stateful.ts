export abstract class Stateful<T extends object> {
  private listeners = new Set<() => void>();

  constructor(private state: T) {}

  public getSnapshot = (): Readonly<T> => {
    return this.state;
  };

  public subscribe = (listener: () => void) => {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  };

  protected setState(partial: Partial<T>): void {
    this.state = {
      ...this.state,
      ...partial,
    };

    this.listeners.forEach((listener) => listener());
  }
}
