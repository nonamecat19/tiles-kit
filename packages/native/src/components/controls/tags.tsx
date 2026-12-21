import { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { HostInstance, TextInputInstance, TextInputKeyPressEvent } from 'react-native';
import { Paint, flat } from '../surface/paint';
import { useSay } from '../text/say';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import { onWeb } from '../web';
import { HEIGHTS, controlRadius } from './button';
import { Glyph } from './glyph';
import { Pressable } from './pressable';
import { TextBox, frameOf } from './textbox';
import type { FieldInputProps } from './textbox';
import { useLatest, useValue } from './value';

export interface TagsWords {
  list: string;
  remove(tag: string): string;
  added(tags: string): string;
  removed(tags: string): string;
  again(tags: string): string;
}

export interface TagsProps extends FieldInputProps {
  value?: readonly string[] | undefined;
  defaultValue?: readonly string[] | undefined;
  onValueChange?: ((values: string[]) => void) | undefined;
  duplicates?: boolean | undefined;
  words?: Partial<TagsWords> | undefined;
}

const BREAK = /[,\n\r\t]+/;
const NONE: readonly string[] = [];
const WORDS: TagsWords = {
  list: 'Tags',
  remove: (tag) => `Remove ${tag}`,
  added: (tags) => `Added: ${tags}`,
  removed: (tags) => `Removed: ${tags}`,
  again: (tags) => `Already there: ${tags}`,
};

const split = (text: string) =>
  text
    .split(BREAK)
    .map((one) => one.trim())
    .filter(Boolean);

export function Tags({
  ref,
  value,
  defaultValue = NONE,
  onValueChange,
  onChangeText,
  onKeyPress,
  onBlur,
  onSubmitEditing,
  duplicates = false,
  words,
  placeholder,
  style,
  ...rest
}: TagsProps): ReactElement {
  const { tone, scale = 'm', disabled = false, readOnly = false } = rest;
  const word = { ...WORDS, ...words };
  const node = useRef<TextInputInstance | null>(null);
  const buttons = useRef<(HostInstance | null)[]>([]);
  const refocus = useRef<number | null>(null);
  useImperativeHandle(ref, () => node.current!, []);
  const [now, change] = useValue<readonly string[]>(value, defaultValue, (next) => onValueChange?.([...next]));
  const [draft, setDraft] = useState('');
  const [say, region] = useSay();
  const theme = useTheme(tone);
  const latest = useLatest({ now, draft });
  const locked = disabled || readOnly;
  const { ink } = frameOf(theme, { toned: tone !== undefined, still: readOnly && !disabled });
  const font = theme.size * SCALES[scale];
  const side = HEIGHTS[scale] - 12;
  const radius = Math.max(0, controlRadius(theme.skin, theme.inner) - 6);

  useLayoutEffect(() => {
    const at = refocus.current;
    refocus.current = null;
    if (at === null || !onWeb) return;
    (buttons.current[Math.min(at, now.length - 1)] ?? node.current)?.focus();
  }, [now]);

  const add = (found: string[]) => {
    const next = [...latest.current.now];
    const [added, again]: [string[], string[]] = [[], []];
    for (const tag of found) {
      if (!duplicates && next.includes(tag)) again.push(tag);
      else {
        next.push(tag);
        added.push(tag);
      }
    }
    if (added.length) change(next);
    if (again.length) say(word.again(again.join(', ')));
    else if (added.length) say(word.added(added.join(', ')));
  };
  const remove = (at: number) => {
    const { now: all } = latest.current;
    const tag = all[at];
    if (locked || tag === undefined) return;
    change(all.filter((_, i) => i !== at));
    say(word.removed(tag));
  };
  const commit = () => {
    const { draft: text } = latest.current;
    if (locked || !text) return;
    setDraft('');
    add(split(text));
  };
  const type = (text: string) => {
    onChangeText?.(text);
    if (!BREAK.test(text)) {
      setDraft(text);
      return;
    }
    const parts = text.split(BREAK);
    const pasted = text.length - latest.current.draft.length > 1;
    const last = pasted ? '' : parts.pop()!.trimStart();
    setDraft(last);
    add(split(parts.join(',')));
  };
  const press = (event: TextInputKeyPressEvent) => {
    onKeyPress?.(event);
    const { key, repeat } = event.nativeEvent as { key: string; repeat?: boolean };
    if (key !== 'Backspace' || repeat || latest.current.draft !== '' || !latest.current.now.length) return;
    remove(latest.current.now.length - 1);
  };

  const list = now.length > 0 && (
    <View role="list" aria-label={word.list} style={{ display: 'contents' }}>
      {now.map((tag, i) => (
        <View
          key={`${tag} ${now.slice(0, i).filter((one) => one === tag).length}`}
          role="listitem"
          style={{ flexDirection: 'row', alignItems: 'center', minHeight: side, maxWidth: '100%' }}
        >
          <Paint rim={flat(fade(ink, 0.62))} ring={1} radius={radius} ink={ink} />
          <Text
            style={{
              flexShrink: 1,
              fontSize: font * 0.92,
              lineHeight: font * 1.2,
              marginVertical: font * 0.18,
              marginHorizontal: font * 0.65,
            }}
          >
            {tag}
          </Text>
          {!locked && (
            <Pressable
              ref={(host) => {
                buttons.current[i] = host;
              }}
              aria-label={word.remove(tag)}
              radius={radius}
              ink={ink}
              ring={-4}
              sink={0}
              onPress={() => {
                refocus.current = i;
                remove(i);
              }}
              style={{ width: Math.max(24, side), minHeight: side, alignItems: 'center', justifyContent: 'center' }}
            >
              <Scope ink={ink} size={font * 0.92}>
                <Glyph name="remove" />
              </Scope>
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
  return (
    <View>
      <TextBox
        autoComplete="off"
        returnKeyType="done"
        {...rest}
        blurOnSubmit={false}
        submitBehavior="submit"
        ref={node}
        placeholder={now.length ? undefined : placeholder}
        value={draft}
        onChangeText={type}
        onKeyPress={press}
        onSubmitEditing={(event) => {
          commit();
          onSubmitEditing?.(event);
        }}
        onBlur={(event) => {
          commit();
          onBlur?.(event);
        }}
        lead={list}
        tight={[true, true]}
        style={[{ flexWrap: 'wrap', gap: 6, padding: 6, paddingHorizontal: 6 }, style]}
        lineStyle={{ minHeight: side, flexBasis: font * 6, paddingHorizontal: 8 }}
      />
      {region}
    </View>
  );
}
