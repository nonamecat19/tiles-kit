export interface Gate {
  isNew(...values: readonly unknown[]): boolean;
  reset(): void;
}

export function createGate(): Gate {
  let last: readonly unknown[] | null = null;
  return {
    isNew(...values) {
      const before = last;
      last = values;
      return !before || values.some((value, i) => !Object.is(value, before[i]));
    },
    reset() {
      last = null;
    },
  };
}
