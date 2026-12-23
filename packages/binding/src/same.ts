type Plain = Record<string, unknown>;

const isPlain = (value: unknown): value is Plain => {
  if (typeof value !== 'object' || value === null) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return Array.isArray(value) || proto === null || proto === Object.prototype;
};

export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && same(a[key], b[key]));
}

type Call = (...args: unknown[]) => unknown;

export function forward<T extends object>(
  value: T,
  isForwarded: (key: string) => boolean,
  read: () => T | undefined,
): T {
  return Object.fromEntries(
    Object.entries(value).map(([key, one]) => [
      key,
      typeof one === 'function' && isForwarded(key)
        ? (...args: unknown[]) => ((read() as Plain | undefined)?.[key] as Call | undefined)?.(...args)
        : one,
    ]),
  ) as T;
}

export const outline = (value: object, isForwarded: (key: string) => boolean): Plain =>
  Object.fromEntries(
    Object.entries(value).map(([key, one]) => [key, typeof one === 'function' && isForwarded(key) ? 'function' : one]),
  );

export function snapshot(value: unknown, depth = 4): unknown {
  if (depth === 0 || !isPlain(value)) return value;
  if (Array.isArray(value)) return value.map((one) => snapshot(one, depth - 1));
  return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, snapshot(one, depth - 1)]));
}
