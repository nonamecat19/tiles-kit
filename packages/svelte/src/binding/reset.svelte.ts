import { untrack } from 'svelte';

export function onReset(form: () => HTMLFormElement | null | undefined, run: () => void): void {
  $effect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hear = (event: Event) => {
      if (event.target !== form()) return;
      clearTimeout(timer);
      timer = setTimeout(() => event.defaultPrevented || untrack(run));
    };
    document.addEventListener('reset', hear);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('reset', hear);
    };
  });
}
