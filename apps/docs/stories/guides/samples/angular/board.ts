import { Component, signal } from '@angular/core';
import { Choice, Field, Slider, Switch, Tile, Wall } from '@tiles-kit/angular';
import type { Sizes } from '@tiles-kit/angular';

const TILES = {
  clock: { size: { w: 3, h: 2 }, tone: 'a', text: '14:05' },
  mail: { size: { w: 2, h: 1 }, tone: 'b', text: '7 messages' },
  map: { size: { w: 1, h: 1 }, tone: 'c', text: 'Map' },
  tasks: { size: { w: 2, h: 1 }, tone: 'd', text: '4 tasks' },
} as const;

type Id = keyof typeof TILES;

@Component({
  selector: 'app-board',
  imports: [Choice, Field, Slider, Switch, Tile, Wall],
  template: `
    <label tkChoice><input tkSwitch type="checkbox" [(checked)]="editing" /> Editing</label>
    <div tkField label="Gap"><input tkSlider max="32" [(value)]="gap" [format]="pixels" /></div>
    <div tkWall cols="6" [gap]="gap()" [editing]="editing()" [(order)]="order" [(sizes)]="sizes">
      @for (id of order(); track id) {
        <article tkTile [id]="id" [size]="tiles[id].size" [tone]="tiles[id].tone">{{ tiles[id].text }}</article>
      }
    </div>
    <p>Order: {{ order().join(', ') }}</p>
  `,
})
export class Board {
  protected readonly tiles = TILES;
  protected readonly order = signal(Object.keys(TILES) as Id[]);
  protected readonly sizes = signal<Sizes>({});
  protected readonly editing = signal(true);
  protected readonly gap = signal(12);
  protected readonly pixels = (value: number) => `${value} px`;
}
