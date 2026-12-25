import { Component, computed, effect, linkedSignal, signal, viewChild } from '@angular/core';
import type { Type } from '@angular/core';
import {
  Button,
  Confirm,
  Dialog,
  DialogClose,
  Disclosure,
  Field,
  Input,
  Menu,
  MenuCheck,
  MenuGroup,
  MenuItem,
  MenuRadio,
  Notifications,
  Popover,
  Tooltip,
  TooltipFor,
  TriggerFor,
  injectNotifications,
} from '../src/index';
import type { DialogSubmitEvent } from '../src/index';
import { log, useScene } from './scene';

const keep = (name: string, read: () => unknown) =>
  Object.defineProperty(globalThis, name, {
    configurable: true,
    value: {
      get current() {
        return read();
      },
    },
  });

@Component({
  selector: 'test-app',
  imports: [
    Button,
    Confirm,
    Dialog,
    Disclosure,
    Menu,
    MenuCheck,
    MenuGroup,
    MenuItem,
    MenuRadio,
    Popover,
    Tooltip,
    TooltipFor,
    TriggerFor,
  ],
  template: `
    @if (state().round) {
      <button tkButton [tkTriggerFor]="menu">More</button>
    } @else {
      <button tkButton [tkTriggerFor]="menu">More</button>
    }
    <div tkMenu #menu="tkMenu" class="mine" (openChange)="log('menu ' + $event)">
      <button tkMenuItem danger [icon]="glyph" (click)="asking.set(true)">Delete</button>
      <button tkMenuItem disabled note="Not now" (click)="log('disabled')">Copy</button>
      <a tkMenuItem href="#help" end="F1">Help</a>
      @if (state().extra) {
        <button tkMenuItem>Extra</button>
      }
      <hr />
      <button tkMenuCheck [checked]="grid()" (checkedChange)="toggle($event)">Grid</button>
      <button tkMenuCheck id="held" [checked]="false" (click)="$event.preventDefault()" (checkedChange)="log('held')">
        Held
      </button>
      <div tkMenuGroup label="Order">
        @for (one of ['name', 'date']; track one) {
          <button tkMenuRadio [checked]="order() === one" (click)="order.set(one)">By {{ one }}</button>
        }
      </div>
    </div>
    <ng-template #glyph><svg viewBox="0 0 24 24" aria-hidden="true"></svg></ng-template>
    <button tkButton icon popovertarget="settings" [tkTooltipFor]="tip">
      <svg viewBox="0 0 24 24" aria-hidden="true"></svg>
    </button>
    <span tkTooltip #tip="tkTooltip" label delay="0">Settings</span>
    <div tkMenu id="settings"><button tkMenuItem>Size</button></div>
    <button tkButton [tkTriggerFor]="popover">Filter</button>
    <div tkPopover #popover="tkPopover" title="Filters" [open]="filter()" (openChange)="showFilter($event)">
      <button type="button" (click)="filter.set(false)">Done</button>
    </div>
    <button tkButton (click)="sheet.set(true)">Sheet</button>
    <dialog tkDialog [(open)]="sheet" title="Room" side="end" closeLabel="Close">text</dialog>
    <dialog
      tkConfirm
      [(open)]="asking"
      title="Delete the wall?"
      confirmLabel="Delete now"
      danger
      [busy]="state().busy"
      (confirmed)="log('confirm'); asking.set(false)"
      (cancelled)="log('cancel')"
    >
      It cannot be undone.
    </dialog>
    <dialog tkConfirm [open]="false" title="Bare" id="bare"></dialog>
    <details tkDisclosure title="First" note="1" defaultOpen (openChange)="log('first ' + $event)">first text</details>
    <details tkDisclosure title="Second" [open]="more()" (openChange)="showMore($event)">second text</details>
  `,
})
class Overlays {
  protected readonly state = useScene({ round: 0, refuse: false, busy: false, extra: false, filter: false });
  protected readonly grid = signal(false);
  protected readonly order = signal('name');
  protected readonly filter = linkedSignal(computed(() => this.state().filter));
  protected readonly asking = signal(false);
  protected readonly sheet = signal(false);
  protected readonly more = signal(false);
  protected readonly log = log;
  private readonly menu = viewChild.required('menu', { read: Menu });
  private readonly popover = viewChild.required(Popover);

  constructor() {
    effect(() => {
      const [menu, popover] = [this.menu(), this.popover()];
      keep('menu', () => menu.api());
      keep('popover', () => popover.api());
    });
  }

  protected toggle(next: boolean) {
    log(`grid ${next}`);
    if (!this.state().refuse) this.grid.set(next);
  }

  protected showFilter(open: boolean) {
    log(`filter ${open}`);
    if (!this.state().refuse) this.filter.set(open);
  }

  protected showMore(open: boolean) {
    log(`second ${open}`);
    if (!this.state().refuse) this.more.set(open);
  }
}

@Component({
  selector: 'test-app',
  imports: [Button, Dialog, DialogClose, Field, Input],
  template: `
    <button tkButton (click)="open.set(true)">Rename</button>
    <button tkButton (click)="shown.set(false)">drop dialog</button>
    @if (shown()) {
      <dialog
        tkDialog
        [open]="open()"
        title="Name this wall"
        [actions]="actions"
        (closed)="close($event)"
        (submitted)="submit($event)"
        [dismiss]="state().dismiss"
      >
        <div tkField label="Wall name"><input tkInput name="wall" required /></div>
        <button tkButton (click)="open.set(false)">From code</button>
        <button tkButton (click)="shown.set(false)">Unmount</button>
      </dialog>
    }
    <ng-template #actions>
      <button tkDialogClose value="cancel">Cancel</button>
      <button tkDialogClose value="never" (click)="$event.preventDefault()">Held</button>
      <button tkButton type="submit" value="save">Save</button>
    </ng-template>
  `,
})
class Dialogs {
  protected readonly state = useScene({ dismiss: undefined as boolean | undefined, keep: false });
  protected readonly open = signal(false);
  protected readonly shown = signal(true);

  protected close(value: string) {
    log(`close ${value || 'none'}`);
    if (!this.state().keep) this.open.set(false);
  }

  protected submit(event: DialogSubmitEvent) {
    if (new FormData(event.target).get('wall') === 'bad') event.preventDefault();
  }
}

@Component({
  selector: 'test-teller',
  imports: [Button],
  template: `<button tkButton (click)="show()">notify</button>`,
})
class Teller {
  private readonly notify = injectNotifications();

  protected show() {
    this.notify.show({ title: 'Saved', duration: 0, onClose: (why) => log(`note ${why}`) });
  }
}

@Component({
  selector: 'test-app',
  imports: [Button, Notifications, Teller],
  template: `
    @if (state().shown) {
      <div tkNotifications [place]="state().place" [tone]="state().tone" [max]="state().max" [label]="state().label">
        <test-teller />
      </div>
    }
    <ng-container tkNotifications #other="tkNotifications" place="top-start">
      <button tkButton (click)="other.notify.show({ title: 'Other', duration: 0 })">other</button>
    </ng-container>
  `,
})
class Notes {
  protected readonly state = useScene({
    shown: true,
    place: undefined as 'top' | 'bottom' | undefined,
    tone: 'a' as 'a' | 'b',
    max: undefined as number | undefined,
    label: undefined as string | undefined,
  });
}

@Component({
  selector: 'test-app',
  imports: [Tooltip, TooltipFor],
  template: `
    @if (state().round) {
      <button type="button" aria-describedby="more" [tkTooltipFor]="tip">trigger</button>
    } @else {
      <button type="button" aria-describedby="more" [tkTooltipFor]="tip">trigger</button>
    }
    <span id="more">more words</span>
    <span tkTooltip #tip="tkTooltip" delay="0" side="bottom" class="mine">tip</span>
  `,
})
class Tips {
  protected readonly state = useScene({ round: 0 });
}

export const SCENES: Record<string, Type<unknown>> = {
  overlays: Overlays,
  dialogs: Dialogs,
  notes: Notes,
  tips: Tips,
};
