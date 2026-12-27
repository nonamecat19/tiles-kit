import * as components from '@tiles-kit/components';
import * as core from '@tiles-kit/core';
import * as engine from '@tiles-kit/core/engine';
import * as themes from '@tiles-kit/themes';
import * as themesDom from '@tiles-kit/themes/dom';
import { button, h, uid } from '../ui/index.ts';

const MODULES: Record<string, object> = {
  'tiles-kit/components': components,
  'tiles-kit/core': core,
  'tiles-kit/core/engine': engine,
  'tiles-kit/themes': themes,
  'tiles-kit/themes/dom': themesDom,
};

const plain = (_: string, value: unknown) =>
  typeof value === 'function' ? 'ƒ' : typeof value === 'number' ? Number(value.toFixed(3)) : value;

const print = (value: unknown): string =>
  typeof value === 'string'
    ? value
    : (JSON.stringify(value, plain, 2)?.replace(
        /\[\s+([^[\]{}]{0,90}?)\s+\]/g,
        (_, body: string) => `[${body.replace(/\s+/g, ' ')}]`,
      ) ?? 'undefined');

export function execute(source: string): string {
  const lines: string[] = [];
  const body = source.replace(
    /^\s*import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm,
    (_, names: string, from: string) => {
      if (!MODULES[from]) throw new Error(`Only these modules are available here: ${Object.keys(MODULES).join(', ')}`);
      return `const {${names.replace(/\bas\b/g, ':')}} = modules[${JSON.stringify(from)}];`;
    },
  );
  const log = (...values: unknown[]) => lines.push(values.map(print).join(' '));
  new Function('modules', 'console', `'use strict';\n${body}`)(MODULES, { log });
  return lines.join('\n');
}

export interface Runnable {
  element: HTMLElement;
  run(): void;
}

export function runnable({ label, code }: { label: string; code: string }): Runnable {
  const id = uid('run');
  const source = code.trim();
  const input = h('textarea', { id, spellcheck: 'false', rows: source.split('\n').length + 1, wrap: 'off' });
  input.value = source;
  const result = h('pre', {
    class: 'lab-result',
    tabindex: 0,
    role: 'region',
    'aria-label': 'Result',
    'aria-live': 'polite',
  });
  const run = () => {
    try {
      result.textContent = execute(input.value) || 'The code printed nothing. Add console.log.';
      result.dataset.state = 'ok';
    } catch (error) {
      result.textContent = String(error);
      result.dataset.state = 'error';
    }
  };
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    run();
  });
  const reset = () => {
    input.value = source;
    run();
  };
  run();
  return {
    element: h(
      'div',
      { class: 'lab-code lab-run' },
      h(
        'div',
        { class: 'lab-code-head' },
        h('label', { for: id }, label),
        button('Reset', reset, true),
        button('Run', run),
      ),
      input,
      result,
    ),
    run,
  };
}
