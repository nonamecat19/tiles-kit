import type { Component } from 'svelte';
import App from './App.svelte';
import Bound from './Bound.svelte';
import Buttons from './Buttons.svelte';
import Controls from './Controls.svelte';
import Display from './Display.svelte';
import DonutScene from './DonutScene.svelte';
import Heard from './Heard.svelte';
import Held from './Held.svelte';
import Overlays from './Overlays.svelte';
import Resets from './Resets.svelte';
import Awaited from './Awaited.svelte';
import Board from './Board.svelte';
import Described from './Described.svelte';
import Doubled from './Doubled.svelte';
import Parts from './Parts.svelte';
import Plain from './Plain.svelte';
import Press from './Press.svelte';
import Shared from './Shared.svelte';
import Slots from './Slots.svelte';
import Themes from './Themes.svelte';
import Wrapped from './Wrapped.svelte';

export const SCENES: Record<string, [scene: Component<any>, props?: Record<string, unknown>]> = {
  app: [App],
  bound: [Bound],
  buttons: [Buttons],
  controls: [Controls],
  display: [Display],
  donut: [DonutScene],
  heard: [Heard],
  held: [Held],
  overlays: [Overlays],
  resets: [Resets],
  awaited: [Awaited],
  board: [Board],
  described: [Described],
  doubled: [Doubled],
  parts: [Parts],
  plain: [Plain],
  press: [Press],
  shared: [Shared],
  sized: [Board, { start: { sizes: { mail: { w: 1, h: 2 } }, opened: null } }],
  slots: [Slots],
  themes: [Themes],
  wrapped: [Wrapped],
};
