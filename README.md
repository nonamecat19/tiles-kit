# tiles-kit

tiles-kit places tiles of different sizes in a grid, draws their outlines and animates reordering. A user can reorder and resize the tiles with a mouse, by touch or from the keyboard. It works with plain HTML, React, Vue, Svelte, Angular and React Native.

[Documentation and live examples](https://nonamecat19.github.io/tiles-kit/) · [npm](https://www.npmjs.com/package/tiles-kit)

```sh
npm install tiles-kit
```

It is one package. Each part has its own import, and an app gets only the parts it imports. React, Vue, Svelte, Angular and React Native are optional peer dependencies: install the one you use.

| Import                 | What is in it                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `tiles-kit/core`       | The wall for the browser. `tiles-kit/core/engine` is the layout without the DOM                                                               |
| `tiles-kit/themes`     | 13 themes as objects and as CSS files, tools for your own theme                                                                               |
| `tiles-kit/components` | Components, such as button, input, dialog, tabs, card and bar chart                                                                           |
| `tiles-kit/react`      | The wall, the components and themes for React 19                                                                                              |
| `tiles-kit/vue`        | The wall, the components and themes for Vue 3.5                                                                                               |
| `tiles-kit/svelte`     | The wall, the components and themes for Svelte 5                                                                                              |
| `tiles-kit/angular`    | The wall, the components and themes for Angular 22                                                                                            |
| `tiles-kit/native`     | An engine, a wall and components for Expo and React Native. They were tested in browsers through `react-native-web` and never run on a device |

## Work on the repository

```sh
pnpm install
pnpm build
pnpm --filter @tiles-kit/docs dev
```

The last command opens the documentation at http://localhost:6006.

## HTML

```html
<main data-wall>
  <div data-tile="clock" data-w="4" data-h="2" data-cut="br" data-tone="a"><div data-in>14:05</div></div>
  <div data-tile="alarm" data-slot="clock" data-tone="b"><div data-in>7:30</div></div>
  <div data-tile="mail" data-w="2" data-tone="c"><div data-in>7 messages</div></div>
</main>
```

```ts
import { wall } from 'tiles-kit/core';
import 'tiles-kit/core/css';
import { masonry } from 'tiles-kit/themes';
import { applyTheme } from 'tiles-kit/themes/dom';

applyTheme(document.body, { theme: masonry, page: true });
wall('[data-wall]').edit(true);
```

A page without a build step is in the guide [HTML without a build](apps/docs/stories/guides/html.mdx).

## React

```tsx
import { useState } from 'react';
import { Theme, Tile, Wall } from 'tiles-kit/react';
import 'tiles-kit/react/css';
import { masonry } from 'tiles-kit/themes';

export function App() {
  const [order, setOrder] = useState(['clock', 'mail', 'map']);

  return (
    <Theme theme={masonry} page>
      <Wall editing order={order} onOrderChange={setOrder}>
        {(id) => (
          <Tile id={id} size={{ w: 2, h: 1 }} tone="c">
            {id}
          </Tile>
        )}
      </Wall>
    </Theme>
  );
}
```

The packages for Vue, Svelte and Angular have the same components. Their guides show the same app in each framework.

## Guides

- [Quick start](apps/docs/stories/guides/start.mdx)
- [React](apps/docs/stories/guides/react.mdx), [Next.js](apps/docs/stories/guides/next.mdx), [Vue](apps/docs/stories/guides/vue.mdx), [Svelte](apps/docs/stories/guides/svelte.mdx), [Angular](apps/docs/stories/guides/angular.mdx)
- [Expo and React Native](apps/docs/stories/guides/native.mdx), [React Native components](apps/docs/stories/guides/native-components.mdx)
- [Adding a theme](apps/docs/stories/guides/themes.mdx)
- [Accessibility](apps/docs/stories/guides/accessibility.mdx), [performance](apps/docs/stories/guides/performance.mdx), [limits](apps/docs/stories/guides/limits.mdx)

## Checks

| Changed files only  | Everything              | What it does                                              |
| ------------------- | ----------------------- | --------------------------------------------------------- |
| `pnpm test`         | `pnpm test:all`         | runs the tests                                            |
| `pnpm format:check` | `pnpm format:check:all` | checks the format                                         |
| `pnpm format`       | `pnpm format:all`       | fixes the format                                          |
| `pnpm check`        | `pnpm check:all`        | the format check, the types, the tests, the build, `dist` |

The commands on the left look at the working tree against `HEAD`, new and deleted files included. `--since main` compares with the point where the branch left `main` instead, as in `pnpm run test --since main`. pnpm takes the options of `pnpm test` for its own, so `run` is needed there. `pnpm check` always checks the types and builds the whole project.

`pnpm run test --list` shows the chosen tests and the change behind each one without running them. A test is chosen when it imports, bundles or reads a changed file. A change to the dependencies, the lockfile or a config chooses every test it can touch. A source file that no test is known to use chooses the tests of its whole package. A deleted file, a stylesheet with an unclosed block and a source file that runs code on load choose every test that loads them, not only the tests that use them by name. Files with nothing but types, `tsconfig.*.json` and the scripts of a package choose no unit tests: the types, the build and `dist` in `pnpm check` cover them.

A change to the Prettier config or version puts every file in scope of the format commands.

The tests need the Chromium and Firefox of Playwright.
