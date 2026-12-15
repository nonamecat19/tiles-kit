# tile-kit

tile-kit places tiles of different sizes in a grid, draws their outlines and animates reordering. A user can reorder and resize the tiles with a mouse, by touch or from the keyboard. It works with plain HTML and with React.

The packages are not published to npm yet. There is no license yet, so no rights to use the code are granted.

| Package                | What is in it                                                                     |
| ---------------------- | --------------------------------------------------------------------------------- |
| `@tile-kit/core`       | The wall for the browser. `@tile-kit/core/engine` is the layout without the DOM   |
| `@tile-kit/themes`     | 13 themes as objects and as CSS files, tools for your own theme                   |
| `@tile-kit/components` | Fourteen components, such as button, input, dialog, tabs and bar chart            |
| `@tile-kit/react`      | The wall, the components and themes for React 19                                  |
| `@tile-kit/native`     | An engine for Expo and React Native, without components and not tested on devices |

## Start

```sh
pnpm install
pnpm build
pnpm --filter @tile-kit/docs dev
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
import { wall } from '@tile-kit/core';
import '@tile-kit/core/css';
import { masonry } from '@tile-kit/themes';
import { applyTheme } from '@tile-kit/themes/dom';

applyTheme(document.body, { theme: masonry, page: true });
wall('[data-wall]').edit(true);
```

A page without a build step is in the guide [HTML without a build](apps/docs/stories/guides/html.mdx).

## React

```tsx
import { useState } from 'react';
import { Theme, Tile, Wall } from '@tile-kit/react';
import '@tile-kit/react/css';
import { masonry } from '@tile-kit/themes';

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

## Guides

- [Quick start](apps/docs/stories/guides/start.mdx)
- [React](apps/docs/stories/guides/react.mdx), [Next.js](apps/docs/stories/guides/next.mdx), [Vue](apps/docs/stories/guides/vue.mdx), [Expo and React Native](apps/docs/stories/guides/native.mdx)
- [Adding a theme](apps/docs/stories/guides/themes.mdx)
- [Accessibility](apps/docs/stories/guides/accessibility.mdx), [performance](apps/docs/stories/guides/performance.mdx), [limits](apps/docs/stories/guides/limits.mdx)

## Checks

`pnpm check` runs the format check, the types, the tests and the build. The tests need the Chromium and Firefox of Playwright.
