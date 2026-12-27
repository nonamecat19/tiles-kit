import type { Meta, StoryObj } from '@storybook/html-vite';
import { presets } from '@tiles-kit/themes';
import { CORE_TOKENS, GROUPS, customTokens, defaultOf, pathOf, placements, usedBy } from '../../src/reference/index.ts';
import type { Token, TokenInfo } from '../../src/reference/index.ts';
import { keep, page, pageCleanup, pageParameters, storyLink } from '../../src/story/index.ts';
import { choice, h, p, rich, table } from '../../src/ui/index.ts';
import { presetStory } from './theme-page.ts';

const meta: Meta = {
  title: 'Themes/Variables',
  id: 'themes-variables',
  tags: ['!autodocs'],
  parameters: pageParameters,
  beforeEach: pageCleanup,
};

export default meta;

const count = Object.keys(presets).length;

function users(token: string): HTMLElement {
  const found = usedBy(token);
  if (!found.length) return h('span', { class: 'doc-soft' }, 'none');
  const rows = found.flatMap((preset) =>
    placements(preset)
      .filter(({ vars }) => token in vars)
      .map(({ where, dark, vars }) =>
        h('li', {}, `${preset.label}, ${where}${dark ? ', dark' : ''}: `, h('code', {}, vars[token]!)),
      ),
  );
  const summary =
    found.length === count
      ? 'all'
      : found.length > 4
        ? `${found.length} of ${count}`
        : found.map((x) => x.label).join(', ');
  return h('details', {}, h('summary', {}, summary), h('ul', {}, ...rows));
}

const usual = (token: Token, info: TokenInfo): Node => {
  const own = defaultOf(token);
  return own === undefined ? rich(info.fallback ?? '—') : h('code', {}, own);
};

export const Variables: StoryObj = {
  name: 'Variables',
  render: keep(() =>
    page(() => {
      const sections = GROUPS.map((group) => {
        const entries = Object.entries(group.tokens) as [Token, TokenInfo][];
        return h(
          'section',
          { 'data-group': group.id },
          h('h2', {}, group.title),
          p(group.about),
          table(
            ['Variable', 'In the theme object', 'What it does', 'Value', 'Default', 'Themes that set it'],
            entries.map(([token, info]) => [
              h('code', {}, token),
              h('code', {}, pathOf(token)),
              rich(info.about),
              rich(info.unit),
              usual(token, info),
              users(token),
            ]),
            group.title,
          ),
        );
      });
      const empty = h('p', { hidden: true, role: 'status' }, 'Nothing found.');
      const search = h('input', {
        type: 'search',
        class: 'doc-input',
        'aria-label': 'Search variables',
        placeholder: 'Name or description',
      });
      let group = '';
      const filter = () => {
        const words = search.value.trim().toLowerCase();
        let left = 0;
        for (const section of sections) {
          let shown = 0;
          for (const row of section.querySelectorAll<HTMLElement>('tbody tr')) {
            const cells = [...row.children]
              .slice(0, 3)
              .map((c) => c.textContent)
              .join(' ')
              .toLowerCase();
            row.hidden = !cells.includes(words);
            if (!row.hidden) shown++;
          }
          section.hidden = shown === 0 || (group !== '' && section.dataset['group'] !== group);
          if (!section.hidden) left += shown;
        }
        empty.hidden = left > 0;
      };
      search.addEventListener('input', filter);
      const pick = choice(
        'Group',
        [['', 'All'], ...GROUPS.map((g) => [g.id as string, g.title] as const)],
        '',
        (next) => {
          group = next;
          filter();
        },
      );
      const custom = Object.values(presets).flatMap((preset) =>
        customTokens(preset).map((name) => [name, preset] as const),
      );
      return [
        h('h1', {}, 'Variables'),
        p(
          'All variables that themes understand. The tables are built from the data of the `tiles-kit/themes` and `tiles-kit/core` packages, so the values match the code.',
          'doc-lead',
        ),
        p(
          'The “Default” column shows what applies when a theme sets nothing. If it names another variable, that variable’s value is used.',
        ),
        p(
          '“In the theme object” is the field to set in a `ThemeDefinition`. Fields that start with `common` can also be set in `tile`, in a tone, in `guest` and in `guestTones`: for example, `common.body` for all tiles and `tones.a.body` for one tone.',
        ),
        h('div', { class: 'doc-bar' }, h('div', { style: 'flex:1 1 240px;max-width:360px' }, search), pick.element),
        empty,
        ...sections,
        h('h2', {}, 'Variables of individual themes'),
        p(
          'A theme can have its own variables with the `--tk-` prefix. They work only inside that theme: other variables refer to them through `var()`. In the theme object they are in `vars`.',
        ),
        table(
          ['Variable', 'Theme', 'Where it is set'],
          custom.map(([name, preset]) => [
            h('code', {}, name),
            h('a', { href: storyLink(presetStory(preset.name)), target: '_top' }, preset.label ?? preset.name),
            [
              ...new Set(
                placements(preset)
                  .filter(({ vars }) => name in vars)
                  .map((x) => `${x.where}${x.dark ? ', dark' : ''}`),
              ),
            ].join('; '),
          ]),
          'Variables of individual themes',
        ),
        h('h2', {}, 'Variables written by the core'),
        p('You can read them in your CSS. Do not set them yourself: the core will overwrite them.'),
        table(
          ['Variable', 'Where', 'Meaning'],
          CORE_TOKENS.map(([name, where, about]) => [h('code', {}, name), where, rich(about)]),
          'Core variables',
        ),
      ];
    }),
  ),
};
