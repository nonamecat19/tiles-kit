import { hydrate, mount, unmount } from 'svelte';
import type { Component } from 'svelte';

export function start<P extends Record<string, any>>(component: Component<P>, props?: P) {
  const target = document.getElementById('app')!;
  const app = (target.firstChild ? hydrate : mount)(component as Component<any>, {
    target,
    props: props ?? {},
  });
  Object.assign(window, { unmount: () => unmount(app) });
}
