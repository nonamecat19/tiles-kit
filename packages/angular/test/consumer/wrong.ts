import { Component } from '@angular/core';
import { Button, Dialog, Theme, Tile, Wall } from '@tiles-kit/angular';

@Component({
  selector: 'app-wrong',
  imports: [Button, Dialog, Theme, Tile, Wall],
  template: `
    <button tkButton look="cold">Save</button>
    <div tkWall gap="wide"></div>
    <div tkTile [id]="5"></div>
    <div tkTile></div>
    <dialog tkDialog [open]="'yes'"></dialog>
    <div tkTheme [theme]="'masonry'"></div>
  `,
})
export class Wrong {}
