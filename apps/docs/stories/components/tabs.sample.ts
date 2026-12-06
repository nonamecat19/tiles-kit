import { tabs } from '@tiles-kit/components';
import { unique } from './markup.ts';

export const sample = (): string => {
  const id = unique('sample-tabs');
  return `<div data-tk="tabs" style="max-width:360px">
  <nav data-part="list" aria-label="Wall settings">
    <a data-part="tab" href="#${id}-size">Size</a>
    <a data-part="tab" href="#${id}-color">Color</a>
    <a data-part="tab" href="#${id}-share">Share</a>
  </nav>
  <section data-part="panel" id="${id}-size"><h3 data-part="title">Size</h3><p style="margin:0">Four columns, three rows.</p></section>
  <section data-part="panel" id="${id}-color"><h3 data-part="title">Color</h3><p style="margin:0">Each tile takes one of four tones.</p></section>
  <section data-part="panel" id="${id}-share"><h3 data-part="title">Share</h3><p style="margin:0">Anyone with the link can look.</p></section>
</div>`;
};

export const start = (root: HTMLElement): (() => void) => {
  const all = [...root.querySelectorAll<HTMLElement>('[data-tk="tabs"]')].map((el) => tabs(el));
  return () => all.forEach((one) => one.destroy());
};
