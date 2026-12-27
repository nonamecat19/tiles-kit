import { getContext, setContext } from 'svelte';

type Close = (value?: string) => void;

const KEY = Symbol('tiles-kit dialog');
export const giveClose = (close: Close): Close => setContext(KEY, close);
export const findClose = (): Close | undefined => getContext(KEY);
