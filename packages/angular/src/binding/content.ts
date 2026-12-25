import { Directive, Injector, TemplateRef, ViewContainerRef, inject, input, output } from '@angular/core';
import type { EmbeddedViewRef, OnChanges, OnInit } from '@angular/core';

export type Content = string | number | TemplateRef<unknown> | null | undefined;

interface Shown {
  $implicit: Content;
}

@Directive({ selector: '[tkShow]' })
export class Show implements OnChanges {
  readonly tkShow = input<Content>();
  private readonly text = inject<TemplateRef<Shown>>(TemplateRef);
  private readonly place = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private used: TemplateRef<unknown> | null = null;
  private view: EmbeddedViewRef<Shown> | null = null;

  ngOnChanges(): void {
    const content = this.tkShow();
    const wanted = content == null ? null : content instanceof TemplateRef ? content : this.text;
    if (wanted !== this.used) {
      this.place.clear();
      this.used = wanted;
      this.view =
        wanted &&
        this.place.createEmbeddedView(
          wanted as TemplateRef<Shown>,
          { $implicit: content },
          { injector: this.injector },
        );
    } else if (this.view && wanted === this.text) this.view.context.$implicit = content;
  }
}

@Directive({ selector: '[tkNone]' })
export class None implements OnInit {
  readonly none = output();

  ngOnInit(): void {
    this.none.emit();
  }
}
