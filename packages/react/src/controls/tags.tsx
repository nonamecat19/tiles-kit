import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactElement } from 'react';
import { tags } from '@tile-kit/components';
import type { Scale, Tags as TagsWidget, TagsOptions, TagsWords } from '@tile-kit/components';
import { useLatest } from '../binding/ref';
import { useWidget } from '../binding/widget';
import { useIds } from './fields';

export interface TagsProps extends Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue'> {
  value?: readonly string[] | undefined;
  defaultValue?: readonly string[] | undefined;
  onValueChange?: ((values: string[]) => void) | undefined;
  duplicates?: boolean | undefined;
  words?: Partial<TagsWords> | undefined;
  scale?: Scale | undefined;
}

export function Tags({
  value,
  defaultValue,
  onValueChange,
  duplicates,
  words,
  scale,
  id,
  'aria-describedby': describedBy,
  className,
  style,
  ref,
  ...rest
}: TagsProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describedBy);
  const [first] = useState(() => [...(value ?? defaultValue ?? [])]);
  const last = useRef<readonly string[]>(first);
  const latest = useLatest({ value, onValueChange });
  const kind = String(rest.required);

  const [attach, widget] = useWidget<HTMLDivElement, TagsOptions, TagsWidget>(
    (el, options) => {
      const made = tags(el, options);
      made.replace(value ?? last.current);
      return made;
    },
    { duplicates, words },
    {
      rebuild: kind,
      listen: (el, signal) => {
        el.addEventListener(
          'tk-tags',
          (event) => {
            if (latest.current.value === undefined) last.current = event.detail.values;
            else event.preventDefault();
            latest.current.onValueChange?.([...event.detail.values]);
          },
          { signal },
        );
      },
    },
  );

  useLayoutEffect(() => {
    if (value === undefined) return;
    last.current = value;
    widget()?.replace(value);
  }, [JSON.stringify(value)]);

  return (
    <div key={kind} data-tk="tags" data-part="box" data-scale={scale} className={className} style={style} ref={attach}>
      <input
        autoComplete="off"
        {...rest}
        {...ids}
        type="text"
        defaultValue={first.join(', ')}
        data-tk="input"
        data-scale={scale}
        ref={ref}
      />
    </div>
  );
}
