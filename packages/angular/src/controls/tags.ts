import { Component, Renderer2, computed, contentChild, inject, input, output, forwardRef } from '@angular/core';
import type { AfterContentInit } from '@angular/core';
import { createTagsControl } from '@tiles-kit/binding';
import type { TagsControl } from '@tiles-kit/binding';
import type { Scale, TagsWords } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { hostElement, useSync } from '../binding/control';
import { FormLink, useForm, useStart } from '../binding/form';
import { BOX } from './context';
import { Input } from './text';

@Component({
  selector: '[tkTags]',
  hostDirectives: [FormLink],
  template: `<ng-content />`,
  host: { 'data-tk': 'tags', 'data-part': 'box', '[attr.data-scale]': 'scale()' },
  providers: [{ provide: BOX, useExisting: forwardRef(() => Tags) }],
})
export class Tags implements AfterContentInit {
  readonly value = input<readonly string[]>();
  readonly valueChange = output<string[]>();
  readonly defaultValue = input<readonly string[]>();
  readonly duplicates = input(undefined, { transform: flag });
  readonly required = input(undefined, { transform: flag });
  readonly words = input<Partial<TagsWords>>();
  readonly scale = input<Scale>();

  private readonly el = hostElement();
  private readonly inner = contentChild.required(Input);
  private readonly renderer = inject(Renderer2);
  private readonly form = useForm<readonly string[]>();
  private readonly begin = useStart();
  private readonly given = computed(() => {
    const written = this.form.written();
    return written ? (written.value ?? []) : this.value();
  });
  private control: TagsControl | null = null;

  constructor() {
    let used: HTMLInputElement | null = null;
    let isRequired: boolean | undefined;
    useSync(
      () => {
        const { element } = this.inner();
        const required = this.required();
        if (used && (used !== element || isRequired !== required)) this.control?.destroy();
        if (required !== undefined && (used !== element || isRequired !== required))
          element.toggleAttribute('required', required);
        used = element;
        isRequired = required;
        if (this.form.written()) element.disabled = this.form.disabled();
        this.control?.sync(this.el);
      },
      () => this.control?.destroy(),
    );
  }

  ngAfterContentInit(): void {
    this.control = createTagsControl(() => ({
      value: this.given(),
      defaultValue: this.defaultValue(),
      onValueChange: (values) => {
        if (this.form.isResetting) return;
        this.form.send(values);
        this.valueChange.emit(values);
        if (this.form.written()) this.control?.sync(this.el);
      },
      duplicates: this.duplicates(),
      words: this.words(),
    }));
    const { element } = this.inner();
    if (!element.hasAttribute('autocomplete')) this.renderer.setAttribute(element, 'autocomplete', 'off');
    if (this.required()) this.renderer.setAttribute(element, 'required', '');
    this.begin(() => {
      const first = this.given() ?? this.defaultValue() ?? [];
      this.renderer.setAttribute(element, 'value', first.join(', '));
      if (this.form.written()) this.renderer.setProperty(element, 'disabled', this.form.disabled());
    });
  }
}
