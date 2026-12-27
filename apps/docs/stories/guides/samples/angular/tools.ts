import { Component, signal, viewChild } from '@angular/core';
import { Bars, Button, Card, Tabs, Tile, Wall } from '@tiles-kit/angular';
import type { Cuts, TileSize } from '@tiles-kit/angular';

@Component({
  selector: 'app-tools',
  imports: [Bars, Button, Card, Tabs, Tile, Wall],
  template: `
    <button tkButton (click)="print()">Print</button>
    <div tkWall #wall="tkWall" [(opened)]="opened">
      <div tkTile id="clock" [size]="size" [cut]="cut" tone="a">14:05</div>
      <div tkTile id="alarm" slot="clock" tone="b" aria-label="Expand the clock" (press)="opened.set('clock')">+</div>
    </div>
    <ng-template #week>
      <figure tkBars label="Steps" [data]="steps" (itemSelect)="picked.set($event.item.label)"></figure>
    </ng-template>
    <ng-template #rules>
      <div tkCard title="Rules" [actions]="actions">A step counts once.</div>
    </ng-template>
    <ng-template #actions><button tkButton look="soft">Edit</button></ng-template>
    <div
      tkTabs
      label="Steps"
      [items]="[
        { id: 'week', label: 'Week', content: week },
        { id: 'rules', label: 'Rules', content: rules },
      ]"
    ></div>
    <p>Picked: {{ picked() }}</p>
  `,
})
export class Tools {
  protected readonly size: TileSize = { w: 4, h: 2, upTo: { 4: { w: 4, h: 3 } } };
  protected readonly cut: Cuts = { br: { w: 1, h: 1 } };
  protected readonly steps = [
    { label: 'Mon', value: 6200 },
    { label: 'Tue', value: 8100 },
  ];
  protected readonly opened = signal<string | null>(null);
  protected readonly picked = signal('');
  private readonly wall = viewChild.required<Wall>('wall');

  protected async print(): Promise<void> {
    await this.wall().api()?.settled();
    window.print();
  }
}
