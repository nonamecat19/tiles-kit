import type { Ref } from 'vue';
import { useTurn } from '../binding/control';

export interface TextModifiers {
  lazy?: boolean | undefined;
  trim?: boolean | undefined;
  number?: boolean | undefined;
}

export interface TextInput {
  value: unknown;
  loose?: unknown;
  first?: string | undefined;
  modifiers?: TextModifiers | undefined;
  send(el: HTMLInputElement | HTMLTextAreaElement): void;
}

function stands(shown: string, wanted: unknown, { trim }: TextModifiers): boolean {
  const own = trim ? shown.trim() : shown;
  if (own === String(wanted ?? '')) return true;
  return typeof wanted === 'number' && own.trim() !== '' && Number(own) === wanted;
}

export function useText(
  node: Readonly<Ref<HTMLInputElement | HTMLTextAreaElement | null>>,
  read: () => TextInput,
): () => Record<string, unknown> {
  const [turn, recheck] = useTurn();
  let isDraft = false;
  let isComposing = false;
  let last: unknown;

  const send = () => {
    isDraft = false;
    if (node.value) read().send(node.value);
    recheck();
  };
  const listeners = {
    onInput() {
      if (isComposing || read().modifiers?.lazy) isDraft = true;
      else send();
    },
    onChange() {
      const { modifiers } = read();
      if (modifiers?.trim && node.value) node.value.value = node.value.value.trim();
      if (modifiers?.lazy) send();
    },
    onCompositionstart() {
      isComposing = true;
    },
    onCompositionend() {
      isComposing = false;
      if (isDraft && !read().modifiers?.lazy) send();
    },
  };

  return () => {
    void turn.value;
    const { value, loose, first, modifiers = {} } = read();
    const el = node.value;
    const isControlled = value !== undefined;
    const wanted = isControlled ? value : loose;
    const isNew = !el || wanted !== last;
    last = wanted;
    if (isNew) isDraft = false;
    if (wanted === undefined) return first === undefined ? listeners : { ...listeners, '^value': first };
    const isKept = el && !isNew && (!isControlled || isDraft);
    return { ...listeners, value: el && (isKept || stands(el.value, wanted, modifiers)) ? el.value : (wanted ?? '') };
  };
}
