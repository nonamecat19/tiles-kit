import type { PropType } from 'vue';

type Kind = abstract new (...args: never[]) => unknown;

export const flag = { type: Boolean as PropType<boolean | undefined>, default: undefined };
export const given = <T>(type: Kind | readonly Kind[] | null = null) => ({
  type: type as unknown as PropType<T | undefined>,
  default: undefined,
});
export const needed = <T>(type: Kind | readonly Kind[] | null = null) => ({
  type: type as unknown as PropType<T>,
  required: true as const,
});
export const text = <T extends string>() => given<T>(String);
export const count = given<number>(Number);
export const words = given<string | number>([String, Number]);

export type Call<A extends unknown[]> = (...args: A) => void;
export const call = <A extends unknown[]>() => given<Call<A>>([Function, Array]);
export const event = <A extends unknown[]>() => null as unknown as (...args: A) => boolean;

export function tell<A extends unknown[]>(listener: Call<A> | undefined, ...args: A): void {
  for (const one of [listener].flat()) one?.(...args);
}
