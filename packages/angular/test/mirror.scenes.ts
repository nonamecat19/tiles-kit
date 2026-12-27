import { Component, afterNextRender } from '@angular/core';
import type { Type } from '@angular/core';
import { masonry } from '@tiles-kit/themes';
import {
  Bars,
  Button,
  Checkbox,
  Choice,
  Choices,
  Dialog,
  DialogClose,
  Donut,
  Field,
  Input,
  InputBox,
  List,
  ListRow,
  ListTask,
  Notifications,
  Progress,
  Radio,
  Ring,
  Select,
  Slider,
  Switch,
  Tabs,
  Textarea,
  Theme,
  Tile,
  Tooltip,
  TooltipFor,
  Wall,
  injectNotifications,
} from '../src/index';

@Component({
  selector: 'test-app',
  imports: [Field, Input, Tooltip, TooltipFor],
  template: `
    <div tkField label="Hinted" error="Bad"><input tkInput data-test="hinted" /></div>
    <div tkField label="Tipped" hint="Help" error="Bad">
      <input tkInput data-test="tipped" [tkTooltipFor]="tip" />
      <span tkTooltip #tip="tkTooltip">tip</span>
    </div>
  `,
})
class Described {}

@Component({
  selector: 'test-app',
  imports: [Tile, Wall],
  template: `
    <div tkWall cols="2" style="width: 300px">
      <div tkTile id="add" label="Alarm" tone="b" aria-label="Add an alarm" (press)="(0)">+</div>
      <div tkTile id="still" aria-label="Quiet">text</div>
    </div>
  `,
})
class Press {}

@Component({
  selector: 'test-app',
  imports: [Donut, Theme],
  template: `
    <div tkTheme [theme]="masonry" style="padding: 20px">
      <figure
        tkDonut
        id="spending"
        class="mine"
        label="Spending"
        [data]="data"
        [center]="{ value: '1,000', label: 'in May' }"
        [format]="money"
        [selected]="null"
        (itemSelect)="(0)"
        scale="s"
      ></figure>
      <figure tkDonut label="Nothing" [data]="[]" empty="No spending" locale="en"></figure>
    </div>
  `,
})
class Donuts {
  protected readonly masonry = masonry;
  protected readonly money = (value: number) => `${value} USD`;
  protected readonly data = [
    { label: 'Rent', value: 600 },
    { label: 'Food', value: 300, tone: 'b' as const },
    { label: 'Lost', value: null },
    { label: 'Fun', value: 100 },
  ];
}

@Component({
  selector: 'test-app',
  imports: [
    Bars,
    Button,
    Dialog,
    Field,
    Input,
    List,
    ListRow,
    Notifications,
    Progress,
    Ring,
    Slider,
    Tabs,
    Textarea,
    Tooltip,
    TooltipFor,
  ],
  template: `
    <ng-container tkNotifications tone="a">
      <button tkButton>notify</button>
      <dialog tkDialog [open]="false" title="Box"><button type="button">inside</button></dialog>
      <div tkField label="Named"><input tkInput data-test="one" /></div>
      <div tkField label="Text"><textarea tkTextarea id="text" [max]="5" count>seven!!</textarea></div>
      <div tkField label="Level"><input tkSlider id="level" defaultValue="20" [format]="decibels" /></div>
      <button type="button" [tkTooltipFor]="tip">trigger</button>
      <span tkTooltip #tip="tkTooltip" delay="0">tip</span>
      <div
        tkProgress
        id="done"
        label="Done"
        [max]="1"
        [value]="0.5"
        [format]="percent"
        locale="de"
        waiting="Waiting"
      ></div>
      <div tkRing label="Ring" [value]="3" [max]="4" [format]="parts"></div>
      <div tkProgress label="Unknown language" [value]="5"></div>
      <figure tkBars label="Days" [data]="days" (itemSelect)="(0)"></figure>
      <div tkTabs label="Tabs" [items]="tabs"></div>
      <a tkButton data-router href="#there" look="hot">linked</a>
      <ul tkList>
        <li><a tkListRow data-router href="#row" class="mine" current>row link</a></li>
        <li><button tkListRow disabled id="off">row off</button></li>
        <li tkListRow id="plain">row plain</li>
      </ul>
    </ng-container>
  `,
})
class Parts {
  protected readonly decibels = (value: number) => `${value} dB`;
  protected readonly percent = { style: 'percent', minimumFractionDigits: 1 } as const;
  protected readonly parts = (value: number, max: number) => `${value} of ${max}`;
  protected readonly days = [
    { label: 'Mon', value: 1 },
    { label: 'Tue', value: 2 },
  ];
  protected readonly tabs = ['x', 'y'].map((id) => ({ id, label: id, content: `${id} content` }));
}

@Component({
  selector: 'button[testGreeting]',
  template: 'Notify',
  hostDirectives: [Button],
})
class Greeting {
  constructor() {
    const { show } = injectNotifications();
    afterNextRender(() => show({ title: 'Hello', duration: 60000 }));
  }
}

@Component({
  selector: 'test-app',
  imports: [
    Bars,
    Button,
    Checkbox,
    Choice,
    Choices,
    Dialog,
    DialogClose,
    Field,
    Greeting,
    Input,
    InputBox,
    List,
    ListRow,
    ListTask,
    Notifications,
    Progress,
    Radio,
    Ring,
    Select,
    Slider,
    Switch,
    Tabs,
    Textarea,
    Theme,
    Tile,
    Tooltip,
    TooltipFor,
    Wall,
  ],
  template: `
    <div tkTheme [theme]="masonry" style="min-height: 800px; padding: 20px">
      <ng-container tkNotifications>
        <section id="walls">
          <div tkWall cols="4" gap="12" editing [opened]="null" [order]="order" style="width: 600px">
            @for (id of order; track id) {
              <div tkTile [id]="id" [size]="sizes[id]" tone="c">{{ id }}</div>
            }
          </div>
          <output id="order">{{ order.join() }}</output>
          <output id="opened">null</output>
          <button>swap tiles</button>
          <button>open map</button>
          <button>gap</button>
        </section>
        <form id="form">
          <div tkField label="Name" hint="Anything"><input tkInput required value="" /></div>
          <div tkField label="Password">
            <span tkInputBox reveal="Show"><input tkInput type="password" /></span>
          </div>
          <div tkField label="Volume"><input tkSlider [value]="40" [format]="volume" [marks]="marks" /></div>
          <div tkField label="Note"><textarea tkTextarea count [max]="10" rows="2" [value]="empty"></textarea></div>
          <div tkField label="Room">
            <select tkSelect [value]="hall">
              <option value="hall">Hall</option>
              <option value="kitchen">Kitchen</option>
            </select>
          </div>
          <fieldset tkChoices legend="Seam">
            <label tkChoice><input tkRadio type="radio" name="seam" value="thin" checked />Thin</label>
            <label tkChoice><input tkRadio type="radio" name="seam" value="wide" />Wide</label>
          </fieldset>
          <label tkChoice hint="Some of them"><input tkCheckbox type="checkbox" indeterminate />All rooms</label>
          <label tkChoice><input tkSwitch type="checkbox" />Snap</label>
          <button tkButton type="submit">Send</button>
          <button type="button">fill</button>
        </form>
        <section id="dialogs">
          <button tkButton>Rename</button>
          <button tkButton>drop dialog</button>
          <dialog tkDialog [open]="false" title="Name this wall" [actions]="actions">
            <div tkField label="Wall name"><input tkInput name="wall" required /></div>
            <button tkButton>From code</button>
            <button tkButton>Unmount</button>
          </dialog>
          <ng-template #actions>
            <button tkDialogClose value="cancel">Cancel</button>
            <button tkButton type="submit" value="save">Save</button>
          </ng-template>
        </section>
        <section id="data">
          <div tkTabs label="Settings" [items]="tabs" [selected]="first"></div>
          <div tkTabs id="free" label="Free" [items]="free" defaultSelected="color"></div>
          <button>other tabs</button>
          <button tkButton [tkTooltipFor]="tip">Share it</button>
          <span tkTooltip #tip="tkTooltip" delay="0">Copies a link</span>
          <div tkProgress label="Upload" [value]="30" waiting="Waiting"></div>
          <div tkRing label="Backup" [value]="30"></div>
          <button>more</button>
          <button>wait</button>
          <figure tkBars label="Steps" [data]="days" labels="all" (itemSelect)="(0)"></figure>
          <button>new data</button>
          <ul tkList aria-label="Rooms">
            <li><a tkListRow href="#kitchen" note="Four tiles" current>Kitchen</a></li>
            <li><button tkListRow end="5 min">Hall</button></li>
            <li>
              <label tkListTask><input tkCheckbox type="checkbox" checked />Buy grout</label>
            </li>
          </ul>
          <ul tkList id="none" empty="Nothing here"></ul>
        </section>
        <button testGreeting id="notify"></button>
      </ng-container>
    </div>
  `,
})
class Page {
  protected readonly masonry = masonry;
  protected readonly empty = '';
  protected readonly hall = 'hall';
  protected readonly first = 'size';
  protected readonly order = ['clock', 'mail', 'map', 'notes'];
  protected readonly sizes: Record<string, { w: number; h: number }> = {
    clock: { w: 2, h: 2 },
    mail: { w: 2, h: 1 },
    map: { w: 1, h: 1 },
    notes: { w: 1, h: 1 },
  };
  protected readonly volume = (value: number) => `${value} of 100`;
  protected readonly marks = [
    { value: 0, label: 'Off' },
    { value: 100, label: 'Full' },
  ];
  protected readonly tabs = ['size', 'color', 'share'].map((id) => ({ id, label: id, content: `${id} content` }));
  protected readonly free = this.tabs.map(({ id }) => ({ id, label: `free ${id}`, content: `${id} free content` }));
  protected readonly days = [
    { label: 'Mon', value: 3 },
    { label: 'Tue', value: 8 },
  ];
}

export const SCENES: Record<string, Type<unknown>> = {
  page: Page,
  parts: Parts,
  described: Described,
  press: Press,
  donuts: Donuts,
};
