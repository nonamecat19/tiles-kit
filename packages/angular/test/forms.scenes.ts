import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import type { Type } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { masonry } from '@tiles-kit/themes';
import {
  Checkbox,
  Choice,
  Choices,
  Field,
  FileInput,
  Input,
  InputBox,
  Radio,
  Range,
  Rating,
  Search,
  Select,
  Slider,
  Stepper,
  Switch,
  Tags,
  Textarea,
  Theme,
} from '../src/index';
import type { RangeValue } from '../src/index';
import { log } from './scene';

const KIT = [
  Checkbox,
  Choice,
  Choices,
  Field,
  FileInput,
  Input,
  InputBox,
  Radio,
  Range,
  Rating,
  Search,
  Select,
  Slider,
  Stepper,
  Switch,
  Tags,
  Textarea,
  Theme,
];

const START = {
  name: 'Ann',
  secret: 'abc',
  note: 'hello',
  room: 'kitchen',
  volume: 30,
  guests: 2 as number | null,
  seats: 3 as number | null,
  pay: [20, 80] as RangeValue,
  skills: ['Angular'] as readonly string[],
  query: 'tiles',
  stars: 3,
  photos: [] as readonly File[],
  terms: false,
  snap: true,
  seam: 'thin',
};
type Values = typeof START;
type Key = keyof Values;

const names = (value: unknown) =>
  JSON.stringify(value, (_, one: unknown) => (one instanceof File ? `file ${one.name}` : one));

@Component({
  selector: 'test-app',
  imports: [...KIT, ReactiveFormsModule],
  template: `
    <div tkTheme [theme]="masonry">
      <form id="form" [formGroup]="form" (ngSubmit)="form.markAllAsTouched()">
        <div tkField label="Name" [error]="wrong('name')"><input tkInput formControlName="name" required /></div>
        <div tkField label="Secret">
          <span tkInputBox reveal="Show"><input tkInput type="password" formControlName="secret" /></span>
        </div>
        <div tkField label="Note"><textarea tkTextarea count max="10" formControlName="note"></textarea></div>
        <div tkField label="Room">
          <select tkSelect formControlName="room">
            @for (one of ['hall', 'kitchen']; track one) {
              <option [value]="one">{{ one }}</option>
            }
          </select>
        </div>
        <div tkField label="Volume"><input tkSlider formControlName="volume" /></div>
        <div tkField label="Guests" [error]="wrong('guests')">
          <span tkStepper formControlName="guests"><input tkInput type="number" min="0" max="9" /></span>
        </div>
        <div tkField label="Seats">
          <span tkStepper><input tkInput type="number" min="0" max="9" formControlName="seats" /></span>
        </div>
        <div tkField label="Pay" [error]="wrong('pay')"><div tkRange gap="10" formControlName="pay"></div></div>
        <div tkField label="Skills" [error]="wrong('skills')">
          <div tkTags required formControlName="skills"><input tkInput /></div>
        </div>
        <div tkField label="Find">
          <span tkSearch><input tkInput type="search" formControlName="query" /></span>
        </div>
        <div tkField label="Taste" [error]="wrong('stars')"><div tkRating formControlName="stars"></div></div>
        <div tkField label="Photos" [error]="wrong('photos')">
          <input tkFileInput multiple formControlName="photos" />
        </div>
        <label tkChoice><input tkCheckbox type="checkbox" formControlName="terms" /> Terms</label>
        <label tkChoice><input tkSwitch type="checkbox" formControlName="snap" /> Snap</label>
        <fieldset tkChoices legend="Seam">
          <label tkChoice><input tkRadio type="radio" value="thin" formControlName="seam" /> Thin</label>
          <label tkChoice><input tkRadio type="radio" value="wide" formControlName="seam" /> Wide</label>
        </fieldset>
        <button type="submit">send</button>
        <button type="reset">native reset</button>
      </form>
    </div>
  `,
})
class Reactive {
  protected readonly masonry = masonry;
  protected readonly form = new FormGroup({
    name: new FormControl(START.name, Validators.minLength(2)),
    secret: new FormControl(START.secret),
    note: new FormControl(START.note),
    room: new FormControl(START.room),
    volume: new FormControl(START.volume),
    guests: new FormControl(START.guests, [Validators.required, Validators.max(5)]),
    seats: new FormControl(START.seats),
    pay: new FormControl<RangeValue>(START.pay, ({ value }) =>
      (value as RangeValue | null)?.[0] === 50 ? { low: true } : null,
    ),
    skills: new FormControl<readonly string[]>(START.skills),
    query: new FormControl(START.query),
    stars: new FormControl(START.stars, [Validators.required, Validators.min(2)]),
    photos: new FormControl<readonly File[]>(START.photos, Validators.required),
    terms: new FormControl(START.terms),
    snap: new FormControl(START.snap),
    seam: new FormControl(START.seam),
  });

  constructor() {
    const { form } = this;
    Object.assign(globalThis, {
      form,
      read: (key: Key) => {
        const { value, touched, dirty, disabled, errors } = form.controls[key];
        return names([value, touched, dirty, disabled, Object.keys(errors ?? {})]);
      },
      write: (patch: Partial<Values>) => form.patchValue(patch as object),
    });
  }

  protected wrong(key: Key): string | null {
    const { touched, errors } = this.form.controls[key];
    return touched && errors ? Object.keys(errors).join(' ') : null;
  }
}

@Component({
  selector: 'test-app',
  imports: [...KIT, FormsModule],
  template: `
    <div tkTheme [theme]="masonry">
      <form id="form" #form="ngForm">
        <div tkField label="Name"><input tkInput name="name" [(ngModel)]="all.name" [disabled]="off()" /></div>
        <div tkField label="Secret">
          <span tkInputBox reveal="Show">
            <input tkInput type="password" name="secret" [(ngModel)]="all.secret" [disabled]="off()" />
          </span>
        </div>
        <div tkField label="Note">
          <textarea tkTextarea count max="10" name="note" [(ngModel)]="all.note" [disabled]="off()"></textarea>
        </div>
        <div tkField label="Room">
          <select tkSelect name="room" [(ngModel)]="all.room" [disabled]="off()">
            <option value="hall">hall</option>
            <option value="kitchen">kitchen</option>
          </select>
        </div>
        <div tkField label="Volume">
          <input tkSlider type="range" name="volume" [(ngModel)]="all.volume" [disabled]="off()" />
        </div>
        <div tkField label="Guests">
          <span tkStepper name="guests" [(ngModel)]="all.guests" [disabled]="off()">
            <input tkInput type="number" min="0" max="9" />
          </span>
        </div>
        <div tkField label="Seats">
          <span tkStepper>
            <input tkInput type="number" min="0" max="9" name="seats" [(ngModel)]="all.seats" [disabled]="off()" />
          </span>
        </div>
        <div tkField label="Pay">
          <div tkRange gap="10" name="pay" [(ngModel)]="all.pay" [disabled]="off()"></div>
        </div>
        <div tkField label="Skills">
          <div tkTags required name="skills" [(ngModel)]="all.skills" [disabled]="off()"><input tkInput /></div>
        </div>
        <div tkField label="Find">
          <span tkSearch>
            <input tkInput type="search" name="query" [(ngModel)]="all.query" [disabled]="off()" />
          </span>
        </div>
        <div tkField label="Taste">
          <div tkRating name="stars" [(ngModel)]="all.stars" [disabled]="off()"></div>
        </div>
        <div tkField label="Photos">
          <input tkFileInput multiple name="photos" [(ngModel)]="all.photos" [disabled]="off()" />
        </div>
        <label tkChoice>
          <input tkCheckbox type="checkbox" name="terms" [(ngModel)]="all.terms" [disabled]="off()" /> Terms
        </label>
        <label tkChoice>
          <input tkSwitch type="checkbox" name="snap" [(ngModel)]="all.snap" [disabled]="off()" /> Snap
        </label>
        <fieldset tkChoices legend="Seam">
          <label tkChoice>
            <input tkRadio type="radio" value="thin" name="seam" [(ngModel)]="all.seam" [disabled]="off()" /> Thin
          </label>
          <label tkChoice>
            <input tkRadio type="radio" value="wide" name="seam" [(ngModel)]="all.seam" [disabled]="off()" /> Wide
          </label>
        </fieldset>
        <button type="reset">native reset</button>
      </form>
      <output id="found">{{ form.valid }}</output>
    </div>
  `,
})
class Model {
  protected readonly masonry = masonry;
  protected readonly off = signal(false);
  protected all: Values = { ...START };

  constructor() {
    const view = inject(ChangeDetectorRef);
    Object.assign(globalThis, {
      read: (key: Key) => names(this.all[key]),
      write: (patch: Partial<Values>) => {
        Object.assign(this.all, patch);
        view.markForCheck();
      },
      disable: (off: boolean) => this.off.set(off),
    });
  }
}

@Component({
  selector: 'test-app',
  imports: [Field, Input, Range, Rating, ReactiveFormsModule, Tags, Textarea],
  template: `
    <div tkField label="Pay">
      <div tkRange [formControl]="pay" (valueChange)="log('pay ' + $event)"></div>
    </div>
    <div tkField label="Taste"><div tkRating [formControl]="stars"></div></div>
    <div tkField label="Skills">
      <div tkTags [formControl]="skills"><input tkInput /></div>
    </div>
    @if (more()) {
      <div tkField label="Again"><div tkRating [formControl]="stars"></div></div>
    }
    <div tkField label="Note"><textarea tkTextarea count max="10" [formControl]="note"></textarea></div>
    <button type="button">after</button>
  `,
})
class Alone {
  protected readonly log = log;
  protected readonly more = signal(true);
  protected readonly pay = new FormControl<RangeValue | null>([10, 20]);
  protected readonly note = new FormControl('');
  protected readonly stars = new FormControl(1);
  protected readonly skills = new FormControl<readonly string[]>([], { updateOn: 'blur' });

  constructor() {
    this.pay.valueChanges.subscribe((value) => {
      if (value && value[1] > 50) this.pay.setValue([value[0], 50]);
    });
    this.skills.valueChanges.subscribe((value) => log(`skills ${value?.join()}`));
    Object.assign(globalThis, {
      read: () => names([this.pay.value, this.stars.value, this.skills.value, this.skills.touched]),
      stars: this.stars,
      note: this.note,
      drop: () => this.more.set(false),
    });
  }
}

export const SCENES: Record<string, Type<unknown>> = { reactive: Reactive, model: Model, alone: Alone };
