import type { ReactElement } from 'react';
import { Path, Pattern, Rect } from 'react-native-svg';

export interface SliceInk {
  ink: string;
  body: string | null;
  slot: number;
}

interface Weave {
  period: number;
  turn: number;
  draw: (ink: string) => ReactElement;
}

const stripe = (period: number, width: number, turn: number, wash = 0): Weave => ({
  period,
  turn,
  draw: (ink) => (
    <>
      {wash > 0 && <Rect width={period} height={period} fill={ink} fillOpacity={wash} />}
      <Rect width={width} height={period} fill={ink} />
    </>
  ),
});

const shape = (period: number, turn: number, d: string): Weave => ({
  period,
  turn,
  draw: (ink) => <Path d={d} fill={ink} fillRule="evenodd" />,
});

const circle = (middle: number, r: number) =>
  `M${middle - r} ${middle}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const WEAVES: readonly (Weave | null)[] = [
  null,
  stripe(6, 1.5, -45),
  stripe(9, 1.5, 45, 0.3),
  shape(6, 0, circle(3, 1.65)),
  stripe(7.5, 5, 45),
  shape(10, 0, 'M5 0H10V5H5ZM0 5H5V10H0Z'),
  shape(7, 45, 'M0 0H7V1H1V7H0Z'),
  shape(7, 0, `M0 0H7V7H0Z${circle(3.5, 1.75)}`),
];

export function SlicePattern({ id, ink, slot }: { id: string; ink: string; slot: number }): ReactElement | null {
  const weave = WEAVES[slot];
  if (!weave) return null;
  return (
    <Pattern
      id={id}
      patternUnits="userSpaceOnUse"
      x={0}
      y={0}
      width={weave.period}
      height={weave.period}
      patternTransform={`rotate(${weave.turn})`}
    >
      {weave.draw(ink)}
    </Pattern>
  );
}

export interface SliceShapeProps extends SliceInk {
  id: string;
  d: string;
  edge: string;
  line: number;
}

export const SliceShape = ({ id, d, edge, line, body, slot }: SliceShapeProps): ReactElement => (
  <>
    {body !== null && <Path d={d} fill={body} fillRule="evenodd" />}
    {WEAVES[slot] && <Path d={d} fill={`url(#${id})`} fillRule="evenodd" />}
    <Path d={d} fill="none" stroke={edge} strokeWidth={line} strokeLinejoin="round" />
  </>
);
