import { Component, signal } from '@angular/core';
import { Button } from '../src/index';

@Component({
  selector: 'test-app',
  imports: [Button],
  template: `
    <button tkButton look="hot" tone="b" [pressed]="false" (click)="add()">Count {{ count() }}</button>
    <button tkButton kind="error" tone="b" type="submit" [busy]="busy()" (click)="busy.set(true)">Send</button>
    <a tkButton href="#help" icon>Help</a>
  `,
})
export class App {
  protected readonly count = signal(0);
  protected readonly busy = signal(false);

  protected add() {
    this.count.update((n) => n + 1);
  }
}
