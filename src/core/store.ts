import type { Unsubscribe } from './types';

type Listener<S> = (state: S, previous: S) => void;

/**
 * Conteneur d'état observable minimal.
 * L'état est remplacé (jamais muté) : les composants comparent les références.
 */
export class Store<S> {
  private state: S;
  private readonly listeners = new Set<Listener<S>>();

  constructor(initial: S) {
    this.state = initial;
  }

  get(): S {
    return this.state;
  }

  set(next: S | ((current: S) => S)): void {
    const previous = this.state;
    const value = typeof next === 'function' ? (next as (current: S) => S)(previous) : next;
    if (Object.is(value, previous)) return;
    this.state = value;
    for (const listener of [...this.listeners]) listener(value, previous);
  }

  /** Fusion superficielle pour les états objets. */
  patch(partial: Partial<S>): void {
    this.set((current) => ({ ...current, ...partial }));
  }

  subscribe(listener: Listener<S>): Unsubscribe {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
