import '@tiles-kit/angular/css';
import { Component, signal, viewChild } from '@angular/core';
import { Button, Dialog, DialogClose, Field, Input, Tabs, Theme, Tile, Wall } from '@tiles-kit/angular';
import type { Sizes, WallApi } from '@tiles-kit/angular';
import { masonry } from '@tiles-kit/themes';

type Room = 'hall' | 'study';

@Component({
  selector: 'app-good',
  imports: [Button, Dialog, DialogClose, Field, Input, Tabs, Theme, Tile, Wall],
  template: `
    <main tkTheme [theme]="theme" page>
      <div tkWall #wall="tkWall" cols="6" [(order)]="order" [(sizes)]="sizes" [(opened)]="opened" editing>
        @for (id of order(); track id) {
          <article tkTile [id]="id" [size]="{ w: 2, h: 1 }">{{ id }}</article>
        }
      </div>
      <button tkButton look="hot" busy (click)="open.set(true)">Save</button>
      <div tkTabs label="Rooms" [items]="tabs" [(selected)]="room"></div>
      <dialog tkDialog [(open)]="open" title="Name" [actions]="actions" (closed)="last = $event">
        <div tkField label="Name" hint="Any"><input tkInput [(value)]="name" /></div>
        <ng-template #actions><button tkDialogClose value="cancel">Cancel</button></ng-template>
      </dialog>
    </main>
  `,
})
export class Good {
  protected readonly theme = masonry;
  protected readonly order = signal<Room[]>(['hall', 'study']);
  protected readonly sizes = signal<Sizes>({});
  protected readonly opened = signal<Room | null>(null);
  protected readonly room = signal<Room>('hall');
  protected readonly open = signal(false);
  protected readonly name = signal('');
  protected readonly tabs: { id: Room; label: string; content: string }[] = [];
  protected last = '';
  private readonly wall = viewChild.required<Wall<Room>>('wall');

  save(): Room[] | undefined {
    const api: WallApi<Room> | null = this.wall().api();
    return api?.save().order;
  }
}
