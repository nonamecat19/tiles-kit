import { Component, model, signal } from '@angular/core';
import {
  Button,
  Dialog,
  DialogClose,
  Field,
  Input,
  Menu,
  MenuItem,
  Tooltip,
  TooltipFor,
  TriggerFor,
  injectNotifications,
} from '@tiles-kit/angular';

@Component({
  selector: 'app-rename',
  imports: [Button, Dialog, DialogClose, Field, Input, Menu, MenuItem, Tooltip, TooltipFor, TriggerFor],
  template: `
    <button tkButton [tkTriggerFor]="menu">Wall</button>
    <div tkMenu #menu="tkMenu"><button tkMenuItem (click)="ask()">Rename</button></div>
    <button tkButton look="soft" [tkTooltipFor]="tip">Share</button>
    <span tkTooltip #tip="tkTooltip">Everyone with the link sees it</span>
    <dialog tkDialog [(open)]="open" title="Name this wall" [actions]="actions" (submitted)="save()">
      <div tkField label="Wall name" hint="Up to 40 characters">
        <input tkInput [(value)]="draft" required maxlength="40" autocomplete="off" />
      </div>
      <ng-template #actions>
        <button tkDialogClose>Cancel</button>
        <button tkButton type="submit">Save</button>
      </ng-template>
    </dialog>
  `,
})
export class Rename {
  readonly name = model.required<string>();
  protected readonly draft = signal('');
  protected readonly open = signal(false);
  private readonly notify = injectNotifications();

  protected ask(): void {
    this.draft.set(this.name());
    this.open.set(true);
  }

  protected save(): void {
    this.name.set(this.draft());
    this.notify.show({ title: 'Wall renamed', text: this.draft(), kind: 'done' });
  }
}
