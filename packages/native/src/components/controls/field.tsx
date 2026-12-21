import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import type { ViewProps } from 'react-native';
import { Mark } from '../display/signs';
import { InRow } from '../layout/axis';
import { Paint } from '../surface/paint';
import { Text } from '../text/text';
import { textOf } from '../text/words';
import { useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';
import { useLatest } from './value';

interface Held {
  required: boolean;
  output: string | undefined;
}

interface Around {
  id: string;
  label: string;
  hint: string;
  error: string;
  hold(held: Held, focus: () => void): () => void;
}

const FieldContext = createContext<Around | null>(null);

export interface ControlProps {
  id?: string | undefined;
  'aria-label'?: string | undefined;
  'aria-labelledby'?: string | undefined;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: boolean | undefined;
  accessibilityHint?: string | undefined;
  required?: boolean | undefined;
}

export interface Control {
  spoken: object;
  label: string | undefined;
  invalid: boolean;
  inField: boolean;
}

const joined = (parts: (string | false | null | undefined)[], by: string) =>
  parts.filter(Boolean).join(by) || undefined;

export function useControl(own: ControlProps, focus: () => void, output?: string): Control {
  const around = useContext(FieldContext);
  const { 'aria-label': name, 'aria-labelledby': labelledBy, required = false } = own;
  const invalid = own['aria-invalid'] ?? Boolean(around?.error);
  const latest = useLatest(focus);
  const hold = around?.hold;
  useLayoutEffect(() => hold?.({ required, output }, () => latest.current()), [hold, required, output, latest]);

  const label = name ?? (labelledBy === undefined ? around?.label : undefined);
  const id = own.id ?? around?.id;
  const byField = around !== null && name === undefined && labelledBy === undefined;
  const spoken = onWeb
    ? {
        id,
        'aria-label': name,
        'aria-labelledby': labelledBy ?? (byField ? `${around.id}-label` : undefined),
        'aria-describedby': joined(
          [own['aria-describedby'], around?.hint && `${around.id}-hint`, around?.error && `${around.id}-error`],
          ' ',
        ),
        'aria-invalid': invalid || undefined,
        'aria-required': required || undefined,
      }
    : {
        id,
        'aria-label': label,
        'aria-labelledby': labelledBy,
        accessibilityHint: joined([around?.error, own.accessibilityHint ?? around?.hint], '. '),
      };
  return { spoken, label, invalid, inField: around !== null };
}

export function Hint({ id, children }: { id?: string; children: ReactNode }): ReactElement {
  return (
    <Text id={id} scale="s" muted>
      {children}
    </Text>
  );
}

export function Fault({ id, children }: { id?: string; children: ReactNode }): ReactElement {
  const { size } = useTheme();
  const { shown, text } = { shown: children != null && children !== '', text: textOf(children) };
  const before = useRef(text);
  useEffect(() => {
    if (Platform.OS === 'ios' && text && text !== before.current) AccessibilityInfo.announceForAccessibility(text);
    before.current = text;
  }, [text]);
  return (
    <View aria-live="polite">
      {shown && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: size * 0.4, marginTop: size * 0.4 }}>
          <Mark kind="fault" size={size * 1.1} />
          <InRow value>
            <Text id={id} scale="s" weight={700}>
              {children}
            </Text>
          </InRow>
        </View>
      )}
    </View>
  );
}

export interface FieldProps extends ViewProps {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null | undefined;
}

export function Field({ label, id: given, hint, error, children, ...rest }: FieldProps): ReactElement {
  const own = useId();
  const id = given ?? own;
  const { size, skin } = useTheme();
  const [held, setHeld] = useState<Held | null>(null);
  const focus = useRef<(() => void) | null>(null);
  const [name, said] = [textOf(label), textOf(hint)];
  const around = useMemo(
    (): Around => ({
      id,
      label: name,
      hint: said,
      error: error ?? '',
      hold(next, go) {
        focus.current = go;
        setHeld((now) => (now?.required === next.required && now.output === next.output ? now : next));
        return () => {
          if (focus.current !== go) return;
          focus.current = null;
          setHeld(null);
        };
      },
    }),
    [id, name, said, error],
  );
  const quiet = !onWeb && held !== null;
  return (
    <FieldContext value={around}>
      <InRow value={false}>
        <View {...rest}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, alignItems: 'flex-start' }}>
              <Text
                id={`${id}-label`}
                scale="s"
                {...(quiet ? { 'aria-hidden': true } : {})}
                {...(onWeb ? { onPress: () => focus.current?.() } : {})}
                style={[{ maxWidth: '100%' }, webOnly({ cursor: 'auto' })]}
              >
                {label}
                {held?.required && ' *'}
              </Text>
            </View>
            {held?.output !== undefined && (
              <View
                {...(onWeb ? {} : { 'aria-hidden': true })}
                style={{ flexShrink: 1, paddingHorizontal: size * 0.35, paddingVertical: size * 0.08 }}
              >
                <Paint body={skin.plate} radius={Math.min(6, skin.button.r ?? 6)} />
                <Text scale="s" style={{ fontVariant: ['tabular-nums'] }}>
                  {held.output}
                </Text>
              </View>
            )}
          </View>
          <View style={{ marginTop: size * 0.4 }}>{children}</View>
          {hint != null && (
            <View style={{ marginTop: size * 0.4 }}>
              <Hint id={`${id}-hint`}>{hint}</Hint>
            </View>
          )}
          <Fault id={`${id}-error`}>{error}</Fault>
        </View>
      </InRow>
    </FieldContext>
  );
}
