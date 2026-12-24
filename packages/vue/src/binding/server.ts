import { getCurrentInstance, onBeforeMount } from 'vue';

export function useServerNode(take: (el: Element) => void): void {
  const self = getCurrentInstance();
  onBeforeMount(() => {
    const el: unknown = self?.vnode.el;
    if (el instanceof Element) take(el);
  });
}
