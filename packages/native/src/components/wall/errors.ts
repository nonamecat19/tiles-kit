export type WallErrorCode = 'duplicate-id' | 'unknown-tile' | 'invalid-value' | 'areas';

export class WallError extends Error {
  override readonly name = 'WallError';
  readonly code: WallErrorCode;
  readonly tiles: readonly string[];

  constructor(code: WallErrorCode, message: string, tiles: readonly string[] = []) {
    super(message);
    this.code = code;
    this.tiles = tiles;
  }
}

const keyOf = ({ code, message }: WallError) => `${code} ${message}`;

export function createReporter(tell: () => ((error: WallError) => void) | undefined) {
  const active = new Map<string, ReadonlySet<string>>();
  return (group: 'markup' | 'plan' | 'open', errors: readonly WallError[]) => {
    const before = active.get(group);
    if (!errors.length && !before?.size) return;
    active.set(group, new Set(errors.map(keyOf)));
    for (const error of errors) {
      if (before?.has(keyOf(error))) continue;
      const report = tell();
      if (report) report(error);
      else console.warn(error.message);
    }
  };
}
