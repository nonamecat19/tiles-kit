import { DocsContainer } from '@storybook/addon-docs/blocks';
import type { DocsContainerProps } from '@storybook/addon-docs/blocks';
import { createElement, useSyncExternalStore } from 'react';
import type { PropsWithChildren } from 'react';
import { mode, onMode } from '../src/story/index.ts';
import { dark, light } from './theme.ts';

export function Container(props: PropsWithChildren<DocsContainerProps>) {
  const now = useSyncExternalStore(onMode, mode);
  return createElement(DocsContainer, { ...props, theme: now === 'dark' ? dark : light });
}
