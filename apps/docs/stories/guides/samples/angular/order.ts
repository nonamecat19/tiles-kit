import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button, Checkbox, Choice, Field, Input, Range, Select, Stepper, Tags } from '@tiles-kit/angular';
import type { RangeValue } from '@tiles-kit/angular';

@Component({
  selector: 'app-order',
  imports: [Button, Checkbox, Choice, Field, Input, Range, ReactiveFormsModule, Select, Stepper, Tags],
  template: `
    <form [formGroup]="form" (ngSubmit)="send()">
      <div
        tkField
        label="Name"
        hint="As in the passport"
        [error]="name.touched && name.invalid ? 'Write a name' : null"
      >
        <input tkInput formControlName="name" />
      </div>
      <div tkField label="Room">
        <select tkSelect formControlName="room">
          <option value="hall">Hall</option>
          <option value="attic">Attic</option>
        </select>
      </div>
      <div tkField label="Guests" [error]="guests.invalid ? 'The room has 6 seats' : null">
        <span tkStepper formControlName="guests"><input tkInput type="number" min="1" max="9" /></span>
      </div>
      <div tkField label="Price"><div tkRange gap="10" formControlName="pay"></div></div>
      <div tkField label="Tags">
        <div tkTags formControlName="tags"><input tkInput /></div>
      </div>
      <label tkChoice><input tkCheckbox type="checkbox" formControlName="tea" /> Tea</label>
      <button tkButton type="submit">Book</button>
      <output>{{ sent() }}</output>
    </form>
  `,
})
export class Order {
  protected readonly name = new FormControl('', { nonNullable: true, validators: Validators.required });
  protected readonly guests = new FormControl<number | null>(2, Validators.max(6));
  protected readonly form = new FormGroup({
    name: this.name,
    room: new FormControl('hall'),
    guests: this.guests,
    pay: new FormControl<RangeValue>([20, 80]),
    tags: new FormControl<readonly string[]>(['window']),
    tea: new FormControl(true),
  });
  protected readonly sent = signal('');

  protected send(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) this.sent.set(JSON.stringify(this.form.value));
  }
}
