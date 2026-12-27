import {
  ApplicationRef,
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import type { Signal, Type } from '@angular/core';
import { extendTheme, flaps, masonry } from '@tiles-kit/themes';
import type { ThemeDefinition } from '@tiles-kit/themes';
import { Theme, Tile, Wall } from '../src/index';
import type { Cuts, Sizes, TileSize, WallError, WallInfo } from '../src/index';
import { log, useScene } from './scene';

const page = globalThis as unknown as { layouts?: number; info?: unknown };
const count = (info: WallInfo) => {
  page.layouts = (page.layouts ?? 0) + 1;
  page.info = info;
};

interface BoardState {
  order: string[];
  tiles: Record<string, TileSize>;
  cuts: Record<string, Cuts>;
  sizes: Sizes | undefined;
  opened: string | null | undefined;
  gap: number | undefined;
  editing: boolean;
  refuse: boolean;
  round: number;
  labelled: boolean;
  tone: 'a' | 'b';
}

function keepStage(wall: Signal<Wall>) {
  effect(() => {
    const { api } = wall();
    Object.defineProperty(globalThis, 'stage', { configurable: true, get: api });
  });
}

const START: BoardState = {
  order: ['clock', 'mail', 'map', 'notes'],
  tiles: { clock: { w: 2, h: 2 }, mail: { w: 2, h: 1 } },
  cuts: {},
  sizes: undefined,
  opened: undefined,
  gap: 10,
  editing: true,
  refuse: false,
  round: 0,
  labelled: false,
  tone: 'a',
};

@Component({
  selector: 'test-app',
  imports: [Wall, Tile],
  template: `
    <div
      tkWall
      [cols]="4"
      [gap]="state().gap"
      [editing]="state().editing"
      [order]="order()"
      (orderChange)="reorder($event)"
      [sizes]="sizes()"
      (sizesChange)="resize($event)"
      [opened]="opened()"
      (openedChange)="show($event)"
      (laidOut)="laidOut($event)"
      (failed)="fail($event)"
      [labels]="labels()"
      style="width: 430px"
      [attr.data-round]="state().round"
    >
      @for (id of order(); track id) {
        <div tkTile [id]="id" [size]="size(id)" [cut]="cut(id)" [tone]="state().tone">
          <b>{{ id }}</b>
        </div>
      }
    </div>
  `,
})
class Board {
  protected readonly state = useScene<BoardState>(
    inject(DOCUMENT).body.getAttribute('data-story') === 'sized'
      ? { ...START, sizes: { mail: { w: 1, h: 2 } }, opened: null }
      : START,
  );
  protected readonly order = linkedSignal(computed(() => this.state().order));
  protected readonly sizes = linkedSignal(computed(() => this.state().sizes));
  protected readonly opened = linkedSignal(computed(() => this.state().opened));
  protected readonly layouts = signal(0);
  protected readonly labels = computed(() => {
    const { labelled, tone } = this.state();
    this.layouts();
    return labelled ? { tile: `tile ${tone}`, moved: (name: string) => `${name} moved ${tone}` } : undefined;
  });
  private readonly wall = viewChild.required<Wall>(Wall);

  constructor() {
    keepStage(this.wall);
  }

  protected size(id: string) {
    const size = this.state().tiles[id];
    return size && { ...size };
  }

  protected cut(id: string) {
    const cut = this.state().cuts[id];
    return cut && { ...cut };
  }

  protected laidOut(info: WallInfo) {
    count(info);
    if (this.state().labelled) this.layouts.update((n) => n + 1);
  }

  protected reorder(next: string[]) {
    log(`order ${next.join()}`);
    if (!this.state().refuse) this.order.set(next);
  }

  protected resize(next: Sizes) {
    log(`sizes ${JSON.stringify(next)}`);
    if (!this.state().refuse && this.state().sizes) this.sizes.set(next);
  }

  protected show(id: string | null) {
    log(`opened ${id}`);
    if (!this.state().refuse && this.state().opened !== undefined) this.opened.set(id);
  }

  protected fail(error: WallError) {
    log(`${error.code} ${error.message}`);
  }
}

@Component({
  selector: 'test-app',
  imports: [Wall, Tile],
  template: `
    <div
      tkWall
      cols="3"
      gap="10"
      editing
      (orderChange)="log('order ' + $event.join())"
      (sizesChange)="log('sizes ' + text($event))"
      (laidOut)="count($event)"
      (failed)="log($event.code + ' ' + $event.tiles.join())"
      style="width: 320px"
    >
      @for (id of state().ids; track $index) {
        <div tkTile [id]="id" [size]="{ w: $index === 3 ? 2 : 1, h: 1 }"></div>
      }
      <div tkTile id="grower" [size]="size()"></div>
    </div>
  `,
})
class Plain {
  protected readonly state = useScene({ ids: ['a', 'b', 'c'] });
  protected readonly size = signal<TileSize>({ w: 1, h: 1 });
  protected readonly log = log;
  protected readonly count = count;
  protected readonly text = (sizes: Sizes) => JSON.stringify(sizes);

  constructor() {
    const app = inject(ApplicationRef);
    Object.assign(globalThis, {
      grow: (next: TileSize) => {
        this.size.set(next);
        app.tick();
      },
    });
  }
}

@Component({
  selector: 'test-app',
  imports: [Wall, Tile],
  template: `
    <div
      tkWall
      #wall="tkWall"
      cols="4"
      [gap]="state().gap"
      [opened]="state().opened"
      (openedChange)="log('opened ' + $event)"
      (laidOut)="count($event)"
      (failed)="log($event.code)"
      style="width: 430px"
    >
      <div tkTile id="first"></div>
      @if (state().more) {
        <div tkTile id="mail"></div>
      }
      @if (state().slow) {
        <div tkTile id="slow"></div>
      }
    </div>
  `,
})
class Awaited {
  protected readonly state = useScene({ more: false, slow: false, opened: 'mail' as string | null, gap: 10 });
  protected readonly log = log;
  protected readonly count = count;
  private readonly wall = viewChild.required<Wall>(Wall);

  constructor() {
    keepStage(this.wall);
  }
}

@Component({
  selector: 'test-app',
  imports: [Wall, Tile],
  template: `
    <div tkWall cols="4" gap="10" [(order)]="order" [(sizes)]="sizes" [(opened)]="opened" editing style="width: 430px">
      @for (id of order(); track id) {
        <div tkTile [id]="id" (click)="log('click ' + id)">{{ id }}</div>
      }
    </div>
    <output id="order">{{ order().join() }}</output>
    <output id="sizes">{{ text(sizes()) }}</output>
    <output id="opened">{{ opened() }}</output>
    <button type="button" (click)="opened.set('b')">open b</button>
  `,
})
class TwoWay {
  protected readonly order = signal(['a', 'b', 'c']);
  protected readonly sizes = signal<Sizes>({});
  protected readonly opened = signal<string | null>(null);
  protected readonly log = log;
  protected readonly text = (sizes: Sizes) => JSON.stringify(sizes);
}

@Component({
  selector: 'test-app',
  imports: [Wall, Tile],
  template: `
    <div tkWall cols="4" [gap]="state().gap" editing (orderChange)="ids.set($event)" style="width: 430px">
      @for (id of ids(); track id) {
        <div tkTile [id]="id">{{ id }}</div>
      }
    </div>
  `,
})
class Followed {
  protected readonly state = useScene({ gap: 10 });
  protected readonly ids = signal(['a', 'b', 'c']);
}

@Component({
  selector: 'test-app',
  imports: [Wall, Tile],
  template: `
    <div tkWall cols="2" style="width: 300px">
      <div tkTile id="add" label="Alarm" tone="b" aria-label="Add an alarm" (press)="log('press')">+</div>
      <div tkTile id="still" aria-label="Quiet" class="mine" title="kept">text</div>
    </div>
    <div tkTile id="late" [size]="size" [cut]="{ br: { w: 1, h: 1 } }" material="glass" slot="2" area="side"></div>
  `,
})
class PressTile {
  protected readonly size: TileSize = { w: 2, h: 1, upTo: { 4: { w: 3, h: 1 } } };
  protected readonly log = log;
}

const spaced = extendTheme(masonry, { name: 'masonry', wall: { gap: 33 } });
const THEMES: Record<string, ThemeDefinition> = { masonry, spaced, flaps };

@Component({
  selector: 'test-app',
  imports: [Theme, Wall, Tile],
  template: `
    <div id="one" tkTheme [theme]="themes[state().first]!" page nonce="abc">
      <div tkWall cols="2" (laidOut)="count($event)" style="width: 300px">
        <div tkTile id="a"></div>
        <div tkTile id="b"></div>
      </div>
    </div>
    @if (state().more) {
      <div id="two" tkTheme [theme]="masonry" mode="dark"></div>
      <div id="three" tkTheme [theme]="flaps"><div id="four" tkTheme [theme]="masonry"></div></div>
    }
  `,
})
class Themes {
  protected readonly state = useScene({ first: 'masonry', more: true });
  protected readonly themes = THEMES;
  protected readonly masonry = masonry;
  protected readonly flaps = flaps;
  protected readonly count = count;
}

@Component({ selector: 'test-app', template: 'nothing of the kit' })
class Bare {}

export const SCENES: Record<string, Type<unknown>> = {
  board: Board,
  sized: Board,
  plain: Plain,
  awaited: Awaited,
  twoWay: TwoWay,
  followed: Followed,
  press: PressTile,
  themes: Themes,
  bare: Bare,
};
