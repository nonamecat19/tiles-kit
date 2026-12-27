import { Component, computed, linkedSignal, signal } from '@angular/core';
import type { Type } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { masonry } from '@tiles-kit/themes';
import {
  Button,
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
  Tooltip,
  TooltipFor,
} from '../src/index';
import type { RangeValue } from '../src/index';
import { log, useScene } from './scene';

const START = {
  guests: 2 as number | null,
  pay: [20, 80] as RangeValue,
  skills: ['Angular', 'Salt, sea'] as readonly string[],
  query: 'tiles',
  stars: 0,
  error: null as string | null,
  refuse: false,
  name: 'skills',
  required: false,
  min: 0,
};

@Component({
  selector: 'test-app',
  imports: [Choice, Choices, Field, FileInput, Input, Radio, Range, Rating, Search, Stepper, Tags, Theme],
  template: `
    <div tkTheme [theme]="masonry">
      <form id="form">
        <div tkField label="Guests" hint="Up to 9" [error]="state().error">
          <span tkStepper [value]="guests()" (valueChange)="change('guests', $event)">
            <input tkInput type="number" min="0" max="9" />
          </span>
        </div>
        <div tkField label="Pay" hint="Per month" [error]="state().error">
          <div
            tkRange
            gap="10"
            step="5"
            [value]="pay()"
            (valueChange)="change('pay', $event)"
            [format]="format"
            name="pay"
          ></div>
        </div>
        <div tkField label="Skills" hint="Press Enter" [error]="state().error">
          <div tkTags [value]="skills()" (valueChange)="change('skills', $event)" [required]="state().required">
            <input tkInput type="text" [name]="state().name" />
          </div>
        </div>
        <div tkField label="Rooms" hint="Any order">
          <div tkTags [defaultValue]="['Hall']" (valueChange)="log('rooms ' + $event.join())">
            <input tkInput type="text" name="rooms" />
          </div>
        </div>
        <div tkField label="Find" hint="By name" [error]="state().error">
          <span tkSearch (cleared)="log('cleared')">
            <input tkInput type="search" [value]="query()" (valueChange)="change('query', $event)" />
          </span>
        </div>
        <div tkField label="Taste" hint="One to five" [error]="state().error">
          <div tkRating empty="No rating" [value]="stars()" (valueChange)="change('stars', $event)"></div>
        </div>
        <div tkField label="Photos" hint="JPEG" [error]="state().error">
          <input tkFileInput look="drop" multiple name="photos" />
        </div>
        <div tkRating readOnly [value]="3.5" [words]="words"></div>
        <fieldset tkChoices legend="View" look="segments" hideLegend scale="s">
          <label tkChoice><input tkRadio type="radio" name="view" value="day" checked /> Day</label>
          <label tkChoice><input tkRadio type="radio" name="view" value="week" /> Week</label>
        </fieldset>
      </form>
    </div>
  `,
})
class Controls {
  protected readonly state = useScene(START);
  protected readonly guests = linkedSignal(computed(() => this.state().guests));
  protected readonly pay = linkedSignal(computed(() => this.state().pay));
  protected readonly skills = linkedSignal(computed(() => this.state().skills));
  protected readonly query = linkedSignal(computed(() => this.state().query));
  protected readonly stars = linkedSignal(computed(() => this.state().stars));
  protected readonly masonry = masonry;
  protected readonly log = log;
  protected readonly format = (value: number) => `${value} k`;
  protected readonly words = (value: number) => `Rated ${value}`;

  protected change(key: 'guests' | 'pay' | 'skills' | 'query' | 'stars', value: unknown) {
    log(`${key} ${JSON.stringify(value)}`);
    if (!this.state().refuse) (this[key] as { set(value: unknown): void }).set(value);
  }
}

@Component({
  selector: 'test-app',
  imports: [Button, Checkbox, Choice, Choices, Field, Input, InputBox, Radio, Select, Slider, Switch, Textarea, Theme],
  template: `
    <div tkTheme [theme]="masonry">
      <form id="form" (submit)="submit($event)">
        <div tkField label="Name" hint="Anything" [error]="error()">
          <input tkInput required [(value)]="name" (keydown)="keys.set(keys() + 1)" autocomplete="name" />
        </div>
        <div tkField label="Password">
          <span tkInputBox reveal="Show"><input tkInput type="password" /></span>
        </div>
        <div tkField label="Volume">
          <input
            tkSlider
            [value]="volume()"
            (valueChange)="volume.set(least($event, 80))"
            [format]="format"
            [marks]="marks"
          />
        </div>
        <div tkField label="Note">
          <textarea tkTextarea [count]="count()" max="10" rows="2" [(value)]="note"></textarea>
        </div>
        <div tkField label="Room">
          <select tkSelect [(value)]="room">
            @for (one of rooms(); track one) {
              <option [value]="one">{{ one }}</option>
            }
          </select>
        </div>
        <fieldset tkChoices legend="Seam" [error]="error() ? 'Pick again' : null">
          <label tkChoice>
            <input
              tkRadio
              type="radio"
              name="seam"
              value="thin"
              [checked]="seam() === 'thin'"
              (checkedChange)="pick('thin')"
            />
            Thin
          </label>
          <label tkChoice>
            <input
              tkRadio
              type="radio"
              name="seam"
              value="wide"
              [checked]="seam() === 'wide'"
              (checkedChange)="pick('wide')"
            />
            Wide
          </label>
        </fieldset>
        <label tkChoice hint="Some of them"><input tkCheckbox type="checkbox" indeterminate /> All rooms</label>
        <label tkChoice><input tkSwitch type="checkbox" [(checked)]="snap" /> Snap</label>
        <button tkButton type="submit">Send</button>
        <button type="button" (click)="fill()">fill</button>
        <button type="button" (click)="count.set(false)">no count</button>
        <button type="button" (click)="isFixed.set(true)">keep seam</button>
        <output id="state">{{ name() }}|{{ room() }}|{{ seam() }}|{{ snap() }}|{{ keys() }}</output>
      </form>
    </div>
  `,
})
class Form {
  protected readonly error = signal<string | null>(null);
  protected readonly name = signal('');
  protected readonly volume = signal(40);
  protected readonly note = signal('');
  protected readonly rooms = signal(['hall', 'kitchen']);
  protected readonly room = signal('kitchen');
  protected readonly seam = signal('thin');
  protected readonly snap = signal(false);
  protected readonly count = signal(true);
  protected readonly isFixed = signal(false);
  protected readonly keys = signal(0);
  protected readonly masonry = masonry;
  protected readonly least = Math.min;
  protected readonly format = (value: number) => `${value} of 100`;
  protected readonly marks = [
    { value: 0, label: 'Off' },
    { value: 100, label: 'Full' },
  ];

  protected submit(event: Event) {
    event.preventDefault();
    log(`submit ${this.name()}`);
    this.error.set(this.name() === 'taken' ? 'This name is taken' : null);
  }

  protected pick(seam: string) {
    log(`seam ${seam}`);
    if (!this.isFixed()) this.seam.set(seam);
  }

  protected fill() {
    this.note.set('from code');
    this.volume.set(10);
  }
}

@Component({
  selector: 'test-app',
  imports: [Field, Input, Slider, Textarea, Tooltip, TooltipFor],
  template: `
    <div tkField label="Hinted" [hint]="state().hint" [error]="state().error">
      <input tkInput data-test="hinted" />
    </div>
    <div tkField label="Tipped" hint="Help" [error]="state().error">
      <input tkInput data-test="tipped" [tkTooltipFor]="tip" />
      <span tkTooltip #tip="tkTooltip" [label]="state().name">tip</span>
    </div>
    <div tkField #named="tkField" label="Named" [error]="state().error">
      @if (state().control === 'one') {
        <input tkInput data-test="one" />
      } @else if (state().control === 'two') {
        <input tkInput data-test="two" />
      }
    </div>
    <output id="api">{{ named.api()?.control?.dataset?.['test'] ?? 'none' }}</output>
    <div tkField label="Text">
      <textarea tkTextarea id="text" [max]="state().max" [count]="state().count" rows="1">seven!!</textarea>
    </div>
    <div tkField label="Level">
      <input tkSlider id="level" value="20" [format]="state().format ? decibels : undefined" />
    </div>
    <input tkSlider id="alone" defaultValue="150" max="200" />
  `,
})
class Described {
  protected readonly state = useScene({
    hint: null as string | null,
    error: 'Bad' as string | null,
    name: false,
    control: 'one' as 'one' | 'two' | 'none',
    max: 5 as number | undefined,
    count: true,
    format: true,
  });
  protected readonly decibels = (value: number) => `${value} dB`;
}

@Component({
  selector: 'test-app',
  imports: [Field, Range, ReactiveFormsModule, Slider],
  template: `
    <div tkField label="Level"><input tkSlider [max]="state().max" [step]="state().step" [value]="150" /></div>
    <div tkField label="Pay"><div tkRange [max]="state().max" [step]="state().step" [value]="[20, 180]"></div></div>
    <div tkField label="Bound level"><input tkSlider [max]="state().max" [formControl]="level" /></div>
    <div tkField label="Bound pay"><div tkRange [max]="state().max" [formControl]="pay"></div></div>
  `,
})
class Limits {
  protected readonly state = useScene({ max: 100, step: 1 });
  protected readonly level = new FormControl(150);
  protected readonly pay = new FormControl<RangeValue>([20, 180]);
}

const FILLED = {
  name: 'Eve',
  note: 'long',
  room: 'kitchen',
  level: 100,
  pay: [30, 70] as RangeValue,
  guests: 3 as number | null,
  stars: 5,
  query: 'wall',
  agree: true,
  seam: 'wide',
  snap: true,
};

@Component({
  selector: 'test-app',
  imports: [
    Checkbox,
    Choice,
    Field,
    Input,
    Radio,
    Range,
    Rating,
    Search,
    Select,
    Slider,
    Stepper,
    Switch,
    Textarea,
    Theme,
  ],
  template: `
    <div tkTheme [theme]="masonry">
      <form id="form">
        <input tkInput name="name" [value]="state().name" />
        <div tkField label="Note">
          <textarea tkTextarea count max="9" name="note" [value]="state().note"></textarea>
        </div>
        <select tkSelect name="room" [value]="state().room">
          <option value="hall">hall</option>
          <option value="kitchen">kitchen</option>
        </select>
        <div tkField label="Level"><input tkSlider name="level" [value]="state().level" /></div>
        <div tkRange name="pay" [value]="state().pay"></div>
        <span tkStepper [value]="state().guests"><input tkInput type="number" name="guests" max="3" /></span>
        <div tkRating name="stars" [value]="state().stars"></div>
        <span tkSearch><input tkInput type="search" name="query" [value]="state().query" /></span>
        <label tkChoice><input tkCheckbox type="checkbox" name="agree" [checked]="state().agree" /> Agree</label>
        <label tkChoice>
          <input tkRadio type="radio" name="seam" value="thin" [checked]="state().seam === 'thin'" /> Thin
        </label>
        <label tkChoice>
          <input tkRadio type="radio" name="seam" value="wide" [checked]="state().seam === 'wide'" /> Wide
        </label>
        <label tkChoice><input tkSwitch type="checkbox" name="snap" [checked]="state().snap" /> Snap</label>
        <input tkInput name="free" />
        <button type="reset">Reset</button>
      </form>
    </div>
  `,
})
class Resets {
  protected readonly masonry = masonry;
  protected readonly state = useScene({
    ...FILLED,
    name: '',
    note: '',
    room: 'hall',
    level: 20,
    pay: [20, 80] as RangeValue,
    guests: 2 as number | null,
    stars: 3,
    query: '',
    agree: false,
    seam: 'thin',
    snap: false,
  });

  constructor() {
    Object.assign(globalThis, { FILLED });
  }
}

@Component({
  selector: 'test-app',
  imports: [Field, Input],
  template: `<div tkField label="Two"><input tkInput /><input tkInput /></div>`,
})
class Doubled {}

export const SCENES: Record<string, Type<unknown>> = {
  controls: Controls,
  form: Form,
  described: Described,
  limits: Limits,
  resets: Resets,
  doubled: Doubled,
};
