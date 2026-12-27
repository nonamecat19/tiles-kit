import type { ComponentProps, ReactElement } from 'react';
import { file } from '@tiles-kit/components';
import type { FileOptions, Scale } from '@tiles-kit/components';
import { useWidget } from '../binding/control';
import { useIds } from './fields';

export interface FileInputProps extends Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue'> {
  look?: 'drop' | undefined;
  scale?: Scale | undefined;
  format?: ((file: File) => string) | undefined;
}

export function FileInput({
  look,
  scale,
  format,
  id,
  'aria-describedby': describedBy,
  ref,
  ...rest
}: FileInputProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describedBy);
  const [attach] = useWidget(
    (el: HTMLInputElement, options: FileOptions) => file(el, options),
    { name: format },
    { ref },
  );
  return <input {...rest} {...ids} type="file" data-tk="file" data-look={look} data-scale={scale} ref={attach} />;
}
