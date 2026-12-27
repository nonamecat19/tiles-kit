import { defineComponent, h, mergeProps } from 'vue';
import type { InputHTMLAttributes } from 'vue';
import { file } from '@tiles-kit/components';
import type { FileOptions, Scale } from '@tiles-kit/components';
import { elementOf, useWidget } from '../binding/control';
import type { Control, Part, Props } from '../binding/part';
import { given, text } from '../binding/props';
import { useField } from './around';

const files = {
  look: text<'drop'>(),
  scale: text<Scale>(),
  format: given<(file: File) => string>(Function),
};

export type FileInputProps = Props<typeof files, Omit<InputHTMLAttributes, 'type' | 'value'>>;

export const FileInput = defineComponent({
  name: 'TkFileInput',
  inheritAttrs: false,
  props: files,
  setup(props, { attrs, expose }) {
    const { ids } = useField(attrs);
    const [node] = useWidget(
      (el: HTMLInputElement, options: FileOptions) => file(el, options),
      () => ({ name: props.format }),
    );
    expose(elementOf(node));
    return () =>
      h(
        'input',
        mergeProps(attrs, {
          ...ids(),
          type: 'file',
          'data-tk': 'file',
          'data-look': props.look,
          'data-scale': props.scale,
          ref: node,
        }),
      );
  },
}) as unknown as Part<FileInputProps, {}, Control<HTMLInputElement>>;
