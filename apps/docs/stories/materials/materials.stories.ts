import { scene } from '@tiles-kit/core';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { choice, range } from '../../src/argtypes.ts';
import { backScene, windowsScene } from '../../src/demo/index.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { h, uid } from '../../src/ui/index.ts';
import { box, tile, wallHtml } from '../wall/kit/box.ts';
import { codeOf, pageCode } from '../wall/kit/code.ts';
import { ready } from '../wall/kit/play.ts';
import { figure } from '../wall/kit/tools.ts';

const meta: Meta = {
  title: 'Materials',
  id: 'materials',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
};

export default meta;

type Mat = 'glass' | 'frost' | 'smoke' | 'line' | 'window';
const MATS: readonly Mat[] = ['glass', 'frost', 'smoke', 'line', 'window'];

function scenic(child: HTMLElement, style = ''): HTMLElement {
  const frame = h('div', { class: 'wk-scenic', style });
  frame.innerHTML = backScene();
  frame.append(child);
  return frame;
}

const SHORT_SCENE = '<div data-scene="back" aria-hidden="true">\n  <div data-depth style="--d: -16">…</div>\n</div>';
const page = (wall: string, more = '') =>
  `<section style="position: relative; isolation: isolate">\n${`${SHORT_SCENE}\n${wall}`
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n')}\n</section>${more}`;

const ALL = wallHtml([
  tile('glass', { w: 3, h: 2, cut: 'br', tone: 'a', mat: 'glass', content: '<div data-in>glass</div>' }),
  tile('dot', {
    w: 1,
    h: 1,
    slot: 'glass',
    tone: 'b',
    mat: 'glass',
    content: '<button data-in type="button" aria-label="Add">+</button>',
  }),
  tile('frost', { w: 3, h: 1, tone: 'b', mat: 'frost', content: '<div data-in>frost</div>' }),
  tile('smoke', { w: 3, h: 1, tone: 'c', mat: 'smoke', content: '<div data-in>smoke</div>' }),
  tile('line', { w: 3, h: 1, tone: 'd', mat: 'line', content: '<div data-in>line</div>' }),
  tile('none', { w: 3, h: 1, tone: 'a', content: '<div data-in>no data-mat</div>' }),
]);

interface BlurArgs {
  blur: number;
}

const blurType = range(
  'Material',
  'The `--tk-blur` variable. `frost` multiplies it by 2.4, `smoke` by 1.6.',
  [0, 40, 1],
  14,
  'px',
);

export const Materials: StoryObj<BlurArgs> = {
  name: 'Glass, frosted glass, smoke, line',
  args: { blur: 14 },
  argTypes: { blur: blurType },
  parameters: {
    docs: codeOf<BlurArgs>(({ blur }) =>
      page(ALL.replace('<div data-wall>', `<div data-wall style="--tk-blur: ${blur}px">`)),
    ),
  },
  render: live<BlurArgs>((args) => {
    const made = box({ html: ALL, options: { cols: 6 } });
    const apply = (blur: number) => made.el.style.setProperty('--tk-blur', `${blur}px`);
    apply(args.blur);
    return {
      element: lab({ label: 'Materials', stage: [scenic(made.element)] }),
      update: (_, all) => apply(all.blur),
      destroy: made.destroy,
    };
  }),
  play: async ({ canvasElement, args }) => {
    const { el } = await ready(canvasElement);
    const filter = getComputedStyle(el.querySelector('[data-tile="frost"]')!, '::before').backdropFilter;
    await expect(filter).toContain(`blur(${Number((args.blur * 2.4).toFixed(2))}px)`);
  },
};

interface OneArgs extends BlurArgs {
  mat: Mat;
}

const oneWall = (mat: Mat) =>
  wallHtml([
    tile('a', { w: 4, h: 2, cut: 'br', cutW: 2, cutH: 1, mat }),
    tile('b', { w: 2, h: 1, slot: 'a', mat }),
    tile('c', { w: 2, h: 1, mat }),
    tile('d', { w: 2, h: 1, mat }),
  ]);

export const One: StoryObj<OneArgs> = {
  name: 'One material',
  args: { mat: 'glass', blur: 14 },
  argTypes: { mat: choice('Material', 'Value of `data-mat` on every tile.', MATS), blur: blurType },
  parameters: {
    docs: codeOf<OneArgs>(({ mat, blur }) =>
      page(oneWall(mat).replace('<div data-wall>', `<div data-wall style="--tk-blur: ${blur}px">`)),
    ),
  },
  render: live<OneArgs>((args) => {
    const made = box({
      html: oneWall(args.mat).replace('<div data-wall>', `<div data-wall>${windowsScene(uid())}`),
      options: { cols: 6 },
    });
    const apply = ({ mat, blur }: OneArgs) => {
      made.el.style.setProperty('--tk-blur', `${blur}px`);
      for (const node of made.el.querySelectorAll<HTMLElement>('[data-tile]')) node.dataset['mat'] = mat;
    };
    apply(args);
    return {
      element: lab({ label: 'One material', stage: [scenic(made.element)] }),
      update: (_, all) => apply(all),
      destroy: made.destroy,
    };
  }),
};

const WINDOWS = wallHtml([
  tile('a', {
    w: 4,
    h: 3,
    cut: 'br',
    cutW: 2,
    cutH: 1,
    tone: 'a',
    mat: 'window',
    content: '<div data-in style="color:#fff">window</div>',
  }),
  tile('b', { w: 2, h: 1, slot: 'a', tone: 'b' }),
  tile('c', { w: 2, h: 1, tone: 'c' }),
  tile('d', { w: 2, h: 2, tone: 'd', mat: 'window', content: '<div data-in style="color:#fff">window</div>' }),
]);

export const Windows: StoryObj = {
  name: 'Windows into one scene',
  parameters: {
    docs: codeOf(() =>
      pageCode(
        WINDOWS.replace(
          '<div data-wall>',
          '<div data-wall>\n  <div data-scene="windows" aria-hidden="true">\n    <div data-depth style="--d: -26; position: absolute; inset: -70px">…</div>\n    <div data-depth style="--d: -54; position: absolute; inset: -70px">…</div>\n    <div data-depth style="--d: -96; position: absolute; inset: -90px">…</div>\n  </div>',
        ),
        { cols: 6 },
        'scene(el);',
      ).replace('import { wall }', 'import { scene, wall }'),
    ),
  },
  render: live(() => {
    let stage: { destroy(): void } | undefined;
    const made = box({
      html: WINDOWS.replace('<div data-wall>', `<div data-wall>${windowsScene(uid())}`),
      options: { cols: 6 },
      ready: (api) => (stage = scene(api.element)),
    });
    return {
      element: lab({ label: 'Windows', stage: [made.element] }),
      destroy() {
        stage?.destroy();
        made.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const { el } = await ready(canvasElement);
    await waitFor(() => expect(el.style.getPropertyValue('--tk-windows').match(/M/g)).toHaveLength(2));
  },
};

interface SceneArgs {
  deep: number;
  stiff: number;
}

const LAYERS = [
  ['#1E6062', -16],
  ['#964A32', -40],
  ['#8C2F3E', -80],
] as const;
const LAYER_CODE = `<section class="stage" style="--tk-deep: DEEP; position: relative">
  <div data-scene>
${LAYERS.map(([, d]) => `    <div data-depth style="--d: ${d}">…</div>`).join('\n')}
  </div>
</section>

<script type="module">
  import { scene } from 'tiles-kit/core';

  const view = scene(document.querySelector('.stage'), { stiff: STIFF });
</script>`;

export const Scene: StoryObj<SceneArgs> = {
  name: 'scene() and depth',
  args: { deep: 1, stiff: 60 },
  argTypes: {
    deep: range('Scene', 'The `--tk-deep` variable: a depth multiplier for all layers.', [0, 3, 0.1], 1),
    stiff: range('Scene', 'Stiffness of the spring that moves the scene after the pointer.', [10, 300, 5], 60),
  },
  parameters: {
    docs: codeOf<SceneArgs>(({ deep, stiff }) =>
      LAYER_CODE.replace('DEEP', String(deep)).replace('STIFF', String(stiff)),
    ),
  },
  render: live<SceneArgs>((args) => {
    const layers = LAYERS.map(([color, d], i) =>
      h(
        'div',
        {
          'data-depth': true,
          style: `--d:${d};position:absolute;left:${10 + i * 24}%;top:${14 + i * 14}%;width:34%;height:48%;border-radius:8px;background:${color};color:#fff;padding:10px;font:400 14px/1.4 var(--lab-mono);inset-inline-end:auto`,
        },
        `--d: ${d}`,
      ),
    );
    const root = h(
      'div',
      { class: 'wk-stage', style: 'position:relative;height:340px;background:#0f4148' },
      h('div', { 'data-scene': true, 'aria-hidden': 'true' }, ...layers),
    );
    const out = facts();
    const paint = () =>
      out.set(
        Object.fromEntries(['--tk-mx', '--tk-my', '--tk-sy'].map((name) => [name, root.style.getPropertyValue(name)])),
      );
    const observer = new MutationObserver(paint);
    let view = scene(root, { stiff: args.stiff });
    const apply = (all: SceneArgs) => root.style.setProperty('--tk-deep', String(all.deep));
    observer.observe(root, { attributes: true, attributeFilter: ['style'] });
    apply(args);
    paint();
    return {
      element: lab({ label: 'scene() and depth', stage: [root], output: [out.element] }),
      update(changed, all) {
        apply(all);
        if (changed.stiff === undefined) return;
        view.destroy();
        view = scene(root, { stiff: changed.stiff });
        apply(all);
      },
      destroy() {
        observer.disconnect();
        view.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('.wk-stage')!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const at = root.getBoundingClientRect();
    root.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: at.right - 1, clientY: at.top + 1 }));
    await waitFor(() => expect(Number(root.style.getPropertyValue('--tk-mx'))).toBeGreaterThan(0.9), { timeout: 4000 });
    root.dispatchEvent(new PointerEvent('pointerleave'));
    await waitFor(() => expect(Number(root.style.getPropertyValue('--tk-mx'))).toBeCloseTo(0, 2), { timeout: 4000 });
  },
};

const CLIP = wallHtml([
  tile('a', { w: 3, h: 2, mat: 'glass' }),
  tile('b', { w: 1, h: 1, mat: 'glass' }),
  tile('c', { w: 1, h: 1, mat: 'glass' }),
]);

export const Clip: StoryObj = {
  name: 'Rounded scene with glass',
  parameters: {
    docs: codeOf(
      () =>
        `<section style="position: relative; border-radius: 40px; overflow: hidden">\n  <div data-scene>…</div>\n  <div data-wall>…</div>\n</section>\n\n<section style="position: relative">\n  <div data-scene style="border-radius: 40px">…</div>\n  <div data-wall>…</div>\n</section>`,
    ),
  },
  render: live(() => {
    const wrong = box({ html: CLIP, options: { cols: 4 } });
    const right = box({ html: CLIP, options: { cols: 4 } });
    const good = scenic(right.element, 'background:none');
    good.querySelector<HTMLElement>('[data-scene]')!.style.borderRadius = '40px';
    return {
      element: lab({
        label: 'Rounded scene with glass',
        stage: [
          h(
            'div',
            { class: 'wk-grid' },
            figure(
              'Wrong: `border-radius` and `overflow: hidden` on the parent of the wall',
              scenic(wrong.element, 'border-radius:40px;overflow:hidden'),
            ),
            figure('Right: `border-radius` on the scene itself', good),
          ),
        ],
      }),
      destroy() {
        wrong.destroy();
        right.destroy();
      },
    };
  }),
};
