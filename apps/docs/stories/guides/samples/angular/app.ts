import { Component, signal } from '@angular/core';
import { Notifications, Theme } from '@tiles-kit/angular';
import { masonry } from '@tiles-kit/themes';
import { Board } from './board';
import { Order } from './order';
import { Rename } from './rename';

@Component({
  selector: 'app-root',
  imports: [Board, Notifications, Order, Rename, Theme],
  template: `
    <main tkTheme [theme]="theme" mode="light" page tkNotifications style="box-sizing: border-box; padding: 24px">
      <h1>{{ name() }}</h1>
      <app-rename [(name)]="name" />
      <app-board />
      <app-order />
    </main>
  `,
})
export class App {
  protected readonly theme = masonry;
  protected readonly name = signal('Kitchen');
}
