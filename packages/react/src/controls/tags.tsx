import type { ComponentProps, ReactElement } from 'react';
import { createTagsControl } from '@tiles-kit/binding';
import type { TagsControl } from '@tiles-kit/binding';
import type { Scale, TagsWords } from '@tiles-kit/components';
import { useControl } from '../binding/control';
import { useLatest } from '../binding/ref';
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
  const kind = String(rest.required);
  const latest = useLatest({ value, defaultValue, onValueChange, duplicates, words, rebuild: kind });
  const [attach, { first }] = useControl<HTMLDivElement, TagsControl>(undefined, () =>
    createTagsControl(() => latest.current),
  );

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
