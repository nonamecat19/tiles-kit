import { presets, resolveTheme } from '@tiles-kit/themes';
import type { Preset, Token, WallToken } from '@tiles-kit/themes';
import { choice, code, codeBlock, copyButton, h, list, note, p, rich, table } from '../../src/demo/doc';
import {
  ALL_TOKENS,
  PARTS,
  THEME_NOTES,
  TONES,
  WALL_TOKENS,
  customTokens,
  defaultOf,
  demoWall,
  isToken,
  keep,
  page,
  passes,
  placements,
  setGlobalMode,
  storyLink,
  text,
  toneWall,
  track,
  verdict,
} from '../../src/demo';
import type { Reading } from '../../src/demo';

const MOTION: readonly WallToken[] = [
  '--tk-stiff',
  '--tk-damp',
  '--tk-stretch',
  '--tk-stagger',
  '--tk-travel',
  '--tk-quant',
  '--tk-tilt',
];
const GEOMETRY = (Object.keys(WALL_TOKENS) as WallToken[]).filter((t) => !MOTION.includes(t));

export const presetStory = (name: string): string => `themes-presets--${name}`;

const isColor = (value: string) => !value.includes('var(') && CSS.supports('color', value);

const value = (raw: string): HTMLElement =>
  h('span', {}, isColor(raw) && h('i', { class: 'doc-chip', style: `background:${raw}` }), h('code', {}, raw));

function settings(preset: Preset, tokens: readonly WallToken[], label: string): HTMLElement {
  const own = preset.vars ?? {};
  return table(
    ['Variable', 'Value', 'Default', 'What it does'],
    tokens.map((token) => {
      const usual = defaultOf(token) ?? '—';
      return [
        h('code', {}, token),
        own[token] ? h('strong', {}, own[token]) : h('span', { class: 'doc-soft' }, `${usual} (default)`),
        usual,
        rich(WALL_TOKENS[token].about),
      ];
    }),
    label,
  );
}

function variables(preset: Preset): Node[] {
  const all = placements(preset);
  const wheres = [...new Set(all.map((x) => x.where))];
  return wheres.flatMap((where) => {
    const light = all.find((x) => x.where === where && !x.dark)?.vars ?? {};
    const dark = all.find((x) => x.where === where && x.dark)?.vars ?? {};
    const names = [...new Set([...Object.keys(light), ...Object.keys(dark)])];
    return [
      h('h3', {}, `${where[0]!.toUpperCase()}${where.slice(1)}`),
      table(
        ['Variable', 'Light version', 'Dark version', 'What it does'],
        names.map((name) => {
          const [a, b] = [(light as Record<string, string>)[name], (dark as Record<string, string>)[name]];
          return [
            h('code', {}, name),
            a === undefined ? '—' : value(a),
            b === undefined ? h('span', { class: 'doc-soft' }, 'the same') : value(b),
            isToken(name) ? rich(ALL_TOKENS[name as Token].about) : 'the theme’s own variable',
          ];
        }),
        `Variables: ${where}`,
      ),
    ];
  });
}

function contrastTable(readings: readonly Reading[]): HTMLElement {
  const cell = (r: Reading) =>
    h(
      'span',
      { class: `doc-num ${passes(r.range) ? 'doc-good' : 'doc-bad'}` },
      `${text(r.range)}${passes(r.range) ? '' : `, ${verdict(r.range)}`}`,
    );
  return table(
    ['Tile', ...Object.values(PARTS)],
    TONES.flatMap((tone) =>
      [false, true].map((guest) => [
        `Tone ${tone}${guest ? ', guest' : ''}`,
        ...(Object.keys(PARTS) as Reading['part'][]).map((part) => {
          const found = readings.find((r) => r.tone === tone && r.guest === guest && r.part === part);
          return found ? cell(found) : '—';
        }),
      ]),
    ),
    'Tone contrast',
  );
}

const families = (preset: Preset): string[] => {
  const type = resolveTheme(preset).type;
  return [...new Set([type.num.font[0], type.font[0]])].filter((f): f is string => Boolean(f));
};

export function themePage(name: string) {
  return {
    render: keep(() => {
      const preset = presets[name]!;
      const notes = THEME_NOTES[name]!;
      const label = preset.label ?? name;
      return page((context) => {
        const demo = demoWall({
          theme: name,
          mode: context.mode,
          onMode: setGlobalMode,
          onTheme: (next) => window.top?.location.assign(storyLink(presetStory(next))),
        });
        track(demo, () => demo.demo.destroy());
        const stage = h('div', { class: 'doc-stage' }, demo);
        const widths = choice(
          'Width',
          [
            ['', 'Full'],
            ['390px', '390'],
            ['740px', '740'],
            ['1000px', '1000'],
          ],
          '',
          (width) => (stage.style.maxWidth = width),
        );
        const shuffle = h('button', { type: 'button', class: 'doc-btn' }, 'Rearrange tiles');
        shuffle.addEventListener('click', () => {
          const saved = demo.demo.wall.save();
          demo.demo.wall.load({ ...saved, order: [...saved.order.slice(4), ...saved.order.slice(0, 4)] });
        });

        const readings = h('div');
        const tones = toneWall(name, context.mode, (all) => readings.replaceChildren(contrastTable(all)));
        const json = codeBlock('', 'Theme JSON');
        const showJson = () => json.set(JSON.stringify(resolveTheme(preset, context.mode), null, 2));
        showJson();
        context.onMode((mode) => {
          demo.demo.setMode(mode);
          tones.element.dataset['mode'] = mode;
          showJson();
        });
        const custom = customTokens(preset);
        const windows =
          name === 'device'
            ? demoWall({
                theme: name,
                mode: context.mode,
                scenery: 'windows',
                tiles: ['clock', 'date', 'build', 'cpu', 'vol'],
                running: false,
              })
            : null;
        if (windows) {
          track(windows, () => windows.demo.destroy());
          context.onMode((mode) => windows.demo.setMode(mode));
        }

        return [
          h('h1', {}, label),
          p(notes.about, 'doc-lead'),
          p(notes.look),
          ...(notes.issues.length ? [note(...notes.issues)] : []),
          h('div', { class: 'doc-bar' }, context.modeChoice(), widths.element, shuffle),
          stage,

          ...(windows
            ? [
                h('h2', {}, 'Windows'),
                p(
                  'Tiles with `data-mat="window"` have no body: through them you see the scene with `data-scene="windows"`, which lies in the wall itself. The scene layers follow the pointer. Here the clock and the build tile are windows. Text contrast on the scene has not been checked, because it depends on the picture.',
                ),
                h('div', { class: 'doc-stage' }, windows),
              ]
            : []),

          h('h2', {}, 'Tones and contrast'),
          p(
            'The wall below shows four tones and guests. Contrast is computed in the browser from the colors that paint the tile and the text. For a gradient, the lowest and highest values over the whole tile body are given. “Too low in places” means that part of the gradient does not meet the requirement. Whether text sits there depends on the content. Patterns on top of the body, such as dots or the hinge, are not counted. The requirement for normal text is 4.5.',
          ),
          h('div', { class: 'doc-stage', style: 'margin-bottom:16px' }, tones.element),
          readings,

          h('h2', {}, 'Geometry'),
          settings(preset, GEOMETRY, 'Geometry'),
          h('h2', {}, 'Motion'),
          p(
            'Press “Rearrange tiles” above the wall to see the motion. If reduced motion is on in the system, tiles jump into place at once.',
          ),
          settings(preset, MOTION, 'Motion'),

          h('h2', {}, 'Setup'),
          code(
            `import '@tiles-kit/core/css';\nimport '@tiles-kit/themes/css/base.css';\nimport '@tiles-kit/themes/css/${name}.css';`,
            'Loading styles',
          ),
          code(
            `<div data-theme="${name}" data-mode="light">\n  <main data-wall>\n    <div data-tile="clock" data-size="6x3" data-tone="a">…</div>\n  </main>\n</div>`,
            'Markup',
          ),
          p(
            `\`data-mode="dark"\` turns on the dark version. The theme does not load fonts. Load them in your app: ${families(
              preset,
            )
              .map((f) => `\`${f}\``)
              .join(', ')}.`,
          ),

          h('h2', {}, 'All variables'),
          ...(custom.length
            ? [
                p(
                  `The theme has its own variables: ${custom.map((c) => `\`${c}\``).join(', ')}. Only this theme uses them.`,
                ),
              ]
            : []),
          ...variables(preset),

          h('h2', {}, 'JSON for native'),
          p(
            'The themes package builds JSON for apps without CSS: the same values, parsed into numbers, colors and layers. `@tiles-kit/native` is only an engine and does not paint tiles, so your code has to apply these values.',
          ),
          code(
            `import theme from '@tiles-kit/themes/json/${name}.json';\n\ntheme.preset;\ntheme.light;\ntheme.dark;`,
            'JSON import',
          ),
          h('p', {}, 'Below is the part for the selected version.'),
          json.element,
          h(
            'div',
            { class: 'doc-bar' },
            copyButton(() => JSON.stringify(preset, null, 2), 'Copy preset'),
          ),
          list([
            'Reference of all variables: the “Variables” page.',
            'Change this theme and get the code: the “Constructor” page.',
          ]),
        ];
      });
    }),
  };
}
