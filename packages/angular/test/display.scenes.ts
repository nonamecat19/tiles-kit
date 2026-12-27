import { Component, computed, signal } from '@angular/core';
import type { Type } from '@angular/core';
import { masonry } from '@tiles-kit/themes';
import {
  Avatar,
  Badge,
  Bars,
  Button,
  Card,
  Checkbox,
  Chip,
  Divider,
  Donut,
  Dot,
  Empty,
  Header,
  Kbd,
  List,
  ListRow,
  ListTask,
  Loading,
  Notice,
  Progress,
  Ring,
  Skeleton,
  Spinner,
  Stat,
  Tabs,
  Theme,
} from '../src/index';
import type { DonutItem } from '../src/index';
import { log, useScene } from './scene';

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

@Component({
  selector: 'test-app',
  imports: [
    Avatar,
    Badge,
    Button,
    Card,
    Chip,
    Divider,
    Dot,
    Empty,
    Header,
    Kbd,
    Loading,
    Notice,
    Skeleton,
    Spinner,
    Stat,
  ],
  template: `
    <main style="display: grid; gap: 12px">
      <ng-template #plus
        ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg
      ></ng-template>
      <ng-template #refresh><button tkButton>Refresh</button></ng-template>
      <ng-template #add><button tkButton icon aria-label="Add"></button></ng-template>
      <ng-template #only><button tkButton>Only an action</button></ng-template>
      <ng-template #look><button tkButton>Search</button></ng-template>
      <ng-template #retry><button tkButton look="line" scale="s" (click)="log('retry')">Retry</button></ng-template>
      <ng-template #face><span tkAvatar name="Ann Lee" aria-hidden="true"></span></ng-template>
      <div tkHeader level="1" title="Jobs" note="Two new today" [actions]="refresh" id="page"></div>
      <div tkHeader title="Saved" id="section"></div>
      <p>
        <span tkBadge id="active" kind="done" look="soft" class="mine">Active</span>
        <span tkBadge id="count">3</span>
        <span tkBadge id="score" kind="done" [dot]="false" tone="a">87</span>
        <span tkBadge id="news" kind="info" tone="a">New</span>
        <span tkDot label="Healthy" kind="done"></span>
        <kbd tkKbd>K</kbd>
      </p>
      <p>
        <button tkChip [pressed]="pressed()" (click)="pressed.set(!pressed())">Remote</button>
        <button tkChip [pressed]="false" disabled (click)="log('disabled')">Office</button>
        @for (skill of skills(); track skill) {
          <span tkChip [removeLabel]="'Remove ' + skill" (removed)="drop(skill)">{{ skill }}</span>
        }
        <span tkChip id="still" [icon]="face">Ann</span>
      </p>
      <p>
        <span tkAvatar name="Ann Mary Lee" id="ann"></span>
        <span tkAvatar name="Єва" id="eva" tone="b" scale="l"></span>
        <span tkAvatar name="Broken" src="data:image/png;base64,AAAA" id="broken"></span>
        <span tkAvatar name="Good" [src]="pixel" id="good"></span>
        <span tkAvatar [icon]="plus" square id="icon"></span>
      </p>
      <div tkCard title="Kitchen" note="Four tiles" [actions]="add" footer="Today" [level]="4" id="plain">Text</div>
      <div tkCard [actions]="only" id="bare"></div>
      <button tkCard title="Pick me" note="Note" [pressed]="picked()" (click)="picked.set(!picked())">Body</button>
      <a tkCard href="#job" title="Job" current data-router>Text</a>
      <hr tkDivider id="line" />
      <div tkDivider label="or" id="or"></div>
      <div tkStat caption="Applied" value="128" delta="12%" trend="down" [icon]="plus" id="stat"></div>
      <div tkStat caption="Seen" value="4" delta="same" id="same"></div>
      <div tkStat caption="Spent" value="4" delta="9%" trend="up" kind="error" id="spent"></div>
      <span tkSpinner label="Searching"></span>
      <span tkSpinner label="Hidden words" hideLabel></span>
      <div tkLoading label="Loading jobs"></div>
      <div tkLoading label="Loading people"><span tkSkeleton shape="circle" scale="s"></span></div>
      <div tkNotice [kind]="state().kind" title="Could not load" [actions]="retry" id="notice">Check the network</div>
      <div tkNotice kind="done" word="Готово" id="done">Saved</div>
      <div tkNotice title="Only a title" id="short"></div>
      <div tkEmpty title="No jobs yet" [level]="3" [icon]="plus" [actions]="look" id="empty">Try fewer filters</div>
      <div tkEmpty title="Nothing" id="nothing"></div>
    </main>
  `,
})
class Display {
  protected readonly state = useScene({ kind: 'error' as 'warning' | 'error' });
  protected readonly pressed = signal(false);
  protected readonly picked = signal(false);
  protected readonly skills = signal(['Angular', 'Vue']);
  protected readonly pixel = PIXEL;
  protected readonly log = log;

  protected drop(skill: string) {
    this.skills.update((all) => all.filter((one) => one !== skill));
  }
}

const DATA = [
  { label: 'Rent', value: 600, id: 'r' },
  { label: 'Food', value: 300, id: 'f', tone: 'b' as const },
  { label: 'Lost', value: null, id: 'l' },
  { label: 'Fun', value: 100, id: 'u' },
] satisfies (DonutItem & { id: string })[];

@Component({
  selector: 'test-app',
  imports: [Bars, Button, Checkbox, Donut, List, ListRow, ListTask, Progress, Ring, Tabs, Theme],
  template: `
    <div tkTheme [theme]="masonry" style="padding: 20px">
      <div
        tkTabs
        id="held"
        label="Settings"
        [items]="tabs()"
        [selected]="tab()"
        (selectedChange)="choose($event)"
        [manual]="state().manual"
      ></div>
      <div tkTabs id="free" label="Free" [items]="free()" defaultSelected="color"></div>
      <ng-template #rich><b>rich</b></ng-template>
      <div
        tkProgress
        id="done"
        label="Done"
        max="1"
        [value]="state().value"
        [format]="percent"
        [locale]="state().locale"
        [waiting]="state().waiting"
        kind="error"
      ></div>
      <div tkRing label="Ring" [value]="3" max="4" [format]="parts" kind="done"></div>
      <figure
        tkBars
        label="Days"
        [look]="state().look"
        [data]="days()"
        (itemSelect)="log('day ' + $event.item.day)"
      ></figure>
      <figure tkBars label="Quiet" id="quiet" [data]="days()"></figure>
      @if (state().shown) {
        <figure
          tkDonut
          id="spending"
          class="mine"
          label="Spending"
          [data]="pie()"
          [look]="state().pie ? 'pie' : undefined"
          [legend]="state().legend"
          [center]="{ value: '1,000', label: 'in May' }"
          [format]="money"
          [selected]="selected()"
          (itemSelect)="pick($event.item.id, $event.index)"
          scale="s"
        ></figure>
      }
      <figure tkDonut label="Nothing" [data]="[]" empty="No spending" locale="en"></figure>
      <ul tkList aria-label="Rooms">
        <li><a tkListRow href="#kitchen" note="Four tiles" class="mine" current>Kitchen</a></li>
        <li><button tkListRow end="5 min" (click)="log('hall')">Hall</button></li>
        <li><button tkListRow disabled id="off">Off</button></li>
        <li tkListRow id="plain">Plain</li>
        <li>
          <label tkListTask note="Today"><input tkCheckbox type="checkbox" checked />Buy grout</label>
        </li>
      </ul>
      <ul tkList id="none" [empty]="state().empty"></ul>
      <a tkButton href="#there" look="hot">linked</a>
    </div>
  `,
})
class Data {
  protected readonly state = useScene({
    ids: ['size', 'color', 'share'],
    manual: false,
    value: 0.5 as number | null,
    locale: 'de' as string | undefined,
    waiting: 'Waiting' as string | undefined,
    look: undefined as 'rows' | undefined,
    days: 2,
    pie: false,
    short: false,
    legend: true,
    shown: true,
    empty: 'Nothing here' as string | undefined,
  });
  protected readonly tab = signal('size');
  protected readonly selected = signal<number | null>(null);
  protected readonly tabs = computed(() => this.state().ids.map((id) => ({ id, label: id, content: `${id} content` })));
  protected readonly free = computed(() =>
    this.state().ids.map((id) => ({ id, label: `free ${id}`, content: `${id} free content` })),
  );
  protected readonly days = computed(() =>
    [
      { label: 'Mon', value: 1, day: 'mo' },
      { label: 'Tue', value: 2, day: 'tu' },
      { label: 'Wed', value: 9, day: 'we' },
    ].slice(0, this.state().days),
  );
  protected readonly pie = computed(() => (this.state().short ? DATA.slice(0, 2) : DATA));
  protected readonly masonry = masonry;
  protected readonly percent = { style: 'percent', minimumFractionDigits: 1 } as const;
  protected readonly parts = (value: number, max: number) => `${value} of ${max}`;
  protected readonly money = (value: number) => `${value} USD`;
  protected readonly log = log;

  protected choose(id: string) {
    log(`tab ${id}`);
    if (id !== 'share') this.tab.set(id);
  }

  protected pick(id: string, index: number) {
    log(`${id}${index}`);
    this.selected.set(index);
  }
}

export const SCENES: Record<string, Type<unknown>> = { display: Display, data: Data };
