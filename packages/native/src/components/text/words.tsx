import { Children, Fragment, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text } from './text';
import type { TextProps } from './text';

const isText = (node: ReactNode): node is string | number => typeof node === 'string' || typeof node === 'number';

export function textOf(node: ReactNode): string {
  if (isText(node)) return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (!isValidElement<{ children?: ReactNode }>(node)) return '';
  const { children } = node.props;
  return typeof children === 'function' ? '' : textOf(children);
}

export const isInline = (node: ReactNode): boolean =>
  Children.toArray(node).every(
    (part) =>
      isText(part) ||
      (isValidElement<{ children?: ReactNode }>(part) &&
        (part.type === Text || part.type === Fragment) &&
        isInline(part.props.children)),
  );

const hasText = (node: ReactNode): boolean =>
  Children.toArray(node).some(
    (part) =>
      isText(part) ||
      (isValidElement<{ children?: ReactNode }>(part) && part.type === Fragment && hasText(part.props.children)),
  );

export function pieces(
  children: ReactNode,
  text: (line: string) => ReactNode,
  other: (node: ReactNode) => ReactNode = (node) => node,
): ReactNode[] {
  const parts: ReactNode[] = [];
  let line = '';
  const flush = () => {
    if (line) parts.push(<Fragment key={`text${parts.length}`}>{text(line)}</Fragment>);
    line = '';
  };
  for (const part of Children.toArray(children)) {
    if (isText(part)) {
      line += String(part);
      continue;
    }
    flush();
    if (!isValidElement<{ children?: ReactNode }>(part)) parts.push(part);
    else {
      const inside = part.type === Fragment ? pieces(part.props.children, text, other) : other(part);
      parts.push(<Fragment key={part.key}>{inside}</Fragment>);
    }
  }
  flush();
  return parts;
}

export interface WordsProps extends Omit<TextProps, 'children' | 'ref'> {
  children?: ReactNode;
}

export function Words({ children, ...rest }: WordsProps): ReactElement {
  if (hasText(children) && isInline(children)) return <Text {...rest}>{children}</Text>;
  return (
    <>
      {pieces(children, (line) => (
        <Text {...rest}>{line}</Text>
      ))}
    </>
  );
}
