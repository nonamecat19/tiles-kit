import { getContext, setContext } from 'svelte';

const KEY = Symbol('tile-kit choices');
export const giveInvalid = (read: () => boolean): (() => boolean) => setContext(KEY, read);
export const findInvalid = (): (() => boolean) | undefined => getContext(KEY);
