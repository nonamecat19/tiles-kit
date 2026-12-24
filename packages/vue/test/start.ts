import { createSSRApp } from 'vue';
import type { Component } from 'vue';

export function start(component: Component, props: Record<string, unknown> = {}) {
  const app = createSSRApp(component, props);
  app.mount('#app');
  Object.assign(window, { unmount: () => app.unmount() });
}
