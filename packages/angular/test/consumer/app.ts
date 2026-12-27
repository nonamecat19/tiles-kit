import { JsonPipe } from '@angular/common';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  Button,
  Dialog,
  Disclosure,
  Divider,
  Field,
  Input,
  Notifications,
  Range,
  Rating,
  Slider,
  Stepper,
  Tags,
  Textarea,
  Theme,
  Tile,
  Wall,
  injectNotifications,
} from '@tiles-kit/angular';
import type { RangeValue } from '@tiles-kit/angular';
import { masonry } from '@tiles-kit/themes';

@Component({
  selector: 'app-send',
  imports: [Button],
  template: `<button tkButton type="button" (click)="notify.show({ title: 'Sent' })">Send</button>`,
})
export class Send {
  protected readonly notify = injectNotifications();
}

@Component({
  selector: 'app-root',
  imports: [
    Button,
    Dialog,
    Disclosure,
    Divider,
    Field,
    Input,
    JsonPipe,
    Notifications,
    Range,
    Rating,
    ReactiveFormsModule,
    Send,
    Slider,
    Stepper,
    Tags,
    Textarea,
    Theme,
    Tile,
    Wall,
  ],
  template: `
    <main tkTheme [theme]="theme" tkNotifications page>
      <div tkWall cols="2" [(order)]="order" editing style="width: 300px">
        @for (id of order(); track id) {
          <article tkTile [id]="id">{{ id }}</article>
        }
      </div>
      <form [formGroup]="form">
        <div tkField label="Pay"><div tkRange formControlName="pay"></div></div>
        <div tkField label="Taste" [error]="form.controls.stars.touched && form.invalid ? 'Pick more' : null">
          <div tkRating formControlName="stars"></div>
        </div>
        <div tkField label="Skills">
          <div tkTags formControlName="skills"><input tkInput /></div>
        </div>
        <div tkField label="Volume"><input tkSlider formControlName="volume" /></div>
        <div tkField label="Guests">
          <span tkStepper formControlName="guests"><input tkInput type="number" /></span>
        </div>
        <div tkField label="Note"><textarea tkTextarea count max="9" formControlName="note"></textarea></div>
      </form>
      <hr tkDivider />
      <details tkDisclosure title="More">more words</details>
      <button tkButton (click)="open.set(true)">Open</button>
      <dialog tkDialog [(open)]="open" title="Box" closeLabel="Close">inside</dialog>
      <app-send />
      <output id="value">{{ form.value | json }}</output>
    </main>
  `,
})
export class App {
  protected readonly theme = masonry;
  protected readonly order = signal(['a', 'b', 'c']);
  protected readonly open = signal(false);
  protected readonly form = new FormGroup({
    pay: new FormControl<RangeValue>([10, 90], { nonNullable: true }),
    stars: new FormControl(1, Validators.min(3)),
    skills: new FormControl<readonly string[]>(['Go'], { nonNullable: true }),
    volume: new FormControl(20),
    guests: new FormControl<number | null>(2),
    note: new FormControl('hi'),
  });
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
