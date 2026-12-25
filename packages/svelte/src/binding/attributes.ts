export function merge(...parts: readonly (object | undefined)[]): Record<string, any> {
  const all: Record<string | symbol, unknown> = {};
  for (const part of parts) {
    const given = { ...part } as Record<string | symbol, unknown>;
    for (const key of Reflect.ownKeys(given)) if (given[key] !== undefined) all[key] = given[key];
  }
  return all;
}

export function joinStyle(
  vars: Readonly<Record<string, string | number | null | undefined>>,
  style?: string | null | undefined,
): string | undefined {
  const own = Object.entries(vars).flatMap(([name, value]) => (value == null ? [] : [`${name}:${value}`]));
  return [...own, ...(style ? [style] : [])].join(';') || undefined;
}
