import { useEffect, useState } from 'react';
import { Animated, useWindowDimensions } from 'react-native';
import type { HostInstance } from 'react-native';
import { useLatest } from '../controls/value';
import { useTheme } from '../theme/theme';
import { onWeb } from '../web';
import { FRAME_MS, FULL, GONE, boxesOf, closing, inside, isSeen, moved, poseOf } from './flight';
import type { Box, Course, FlightMotion, Pose } from './flight';
import { sourceNow } from './source';
import type { Source } from './source';

type Part = keyof Pose;

export interface Flight {
  readonly parts: Readonly<Record<Part, Animated.Value>>;
  hold(host: HostInstance | null): void;
  laid(): void;
  open(): void;
  close(done: () => void): void;
  stop(): void;
}

interface Input {
  source: Source | null;
  calm: boolean;
  motion: FlightMotion;
  screen: Course['screen'];
  takeDrag: () => { x: number; y: number };
}

interface Running {
  boxes: readonly Box[];
  rest: Box;
  full: Box;
  from: number;
}

const PARTS = Object.keys(FULL) as Part[];
const SLACK = 1e-4;

function measure(host: HostInstance | null, then: (box: Box | null) => void): void {
  const node = host as (HostInstance & { getBoundingClientRect?: () => Box }) | null;
  if (!node) then(null);
  else if (onWeb) then(node.getBoundingClientRect!());
  else node.measureInWindow((x, y, w, h) => then({ left: x, top: y, right: x + w, bottom: y + h }));
}

function createFlight(read: () => Input): Flight {
  const parts = Object.fromEntries(PARTS.map((part) => [part, new Animated.Value(GONE[part])])) as Flight['parts'];
  let host: HostInstance | null = null;
  let isLaid = false;
  let isWaiting = false;
  let isOpen = false;
  let turn = 0;
  let running: Running | null = null;
  let known: Pick<Course, 'rest' | 'full' | 'screen'> | null = null;

  const pose = (to: Pose) => {
    for (const part of PARTS) parts[part].setValue(to[part]);
  };
  const boxNow = ({ boxes, from }: Running) =>
    boxes[Math.min(boxes.length - 1, Math.max(0, Math.round((Date.now() - from) / FRAME_MS)))]!;

  const fly = (course: Course, isOpening: boolean, done: () => void) => {
    const { motion } = read();
    const { rest, full } = course;
    const mine = ++turn;
    const boxes = boxesOf(course, isOpening ? motion : closing(motion));
    const poses = boxes.map((box) => poseOf(box, rest, full));
    const duration = (boxes.length - 1) * FRAME_MS;
    const at = (part: Part, t: number) => {
      const place = Math.min(1, t) * (poses.length - 1);
      const i = Math.min(poses.length - 2, Math.floor(place));
      return poses[i]![part] + (poses[i + 1]![part] - poses[i]![part]) * (place - i);
    };
    known = course;
    running = { boxes, rest, full, from: Date.now() };
    for (const part of PARTS) {
      const [from, to] = [poses[0]![part], poses.at(-1)![part]];
      parts[part].setValue(from);
      if (Math.abs(to - from) < SLACK) continue;
      const easing = (t: number) => (at(part, t) - from) / (to - from);
      Animated.timing(parts[part], { toValue: to, duration, easing, useNativeDriver: !onWeb }).start();
    }
    Animated.timing(new Animated.Value(0), { toValue: 1, duration, useNativeDriver: false }).start(() => {
      if (mine !== turn) return;
      running = null;
      pose(isOpening ? FULL : GONE);
      done();
    });
  };

  const land = (mine: number) =>
    measure(host, (full) => {
      if (mine !== turn || !isWaiting || !full) return;
      measure(read().source?.current ?? null, (from) => {
        if (mine !== turn || !isWaiting) return;
        isWaiting = false;
        const { screen } = read();
        const rest = from && isSeen(from, screen) ? from : inside(full);
        fly({ start: rest, aim: full, rest, full, screen }, true, () => {});
      });
    });

  const halt = () => {
    turn++;
    for (const part of PARTS) parts[part].stopAnimation();
  };

  return {
    parts,
    hold(next) {
      host = next;
      if (!next) isLaid = false;
    },
    laid() {
      isLaid = true;
      if (isWaiting) land(turn);
      else if (!running) known = null;
    },
    open() {
      const { calm, screen } = read();
      const wasOpen = isOpen;
      isOpen = true;
      if (calm) {
        halt();
        running = null;
        isWaiting = false;
        pose(FULL);
        return;
      }
      if (running && known && !wasOpen) {
        const start = boxNow(running);
        halt();
        fly({ ...known, start, aim: known.full, screen }, true, () => {});
        return;
      }
      if (wasOpen) return;
      halt();
      pose(GONE);
      isWaiting = true;
      if (isLaid) land(turn);
    },
    close(done) {
      const { calm, source, screen, takeDrag } = read();
      isOpen = false;
      const wasRunning = running;
      halt();
      const drag = takeDrag();
      const isDragged = drag.x !== 0 || drag.y !== 0;
      if (calm || isWaiting || !host) {
        isWaiting = false;
        running = null;
        pose(GONE);
        done();
        return;
      }
      const mine = turn;
      const start = wasRunning ? boxNow(wasRunning) : null;
      const leave = (full: Box) =>
        measure(source?.current ?? null, (to) => {
          if (mine !== turn) return;
          const rest = to && isSeen(to, screen) ? to : inside(full);
          fly({ start: moved(start ?? full, drag.x, drag.y), aim: rest, rest, full, screen }, false, done);
        });
      const isSame = known?.screen.width === screen.width && known.screen.height === screen.height;
      if (known && isSame && (wasRunning || isDragged)) leave(known.full);
      else measure(host, (now) => leave(now!));
    },
    stop() {
      halt();
      isOpen = false;
      isWaiting = false;
      running = null;
    },
  };
}

export function useFlight(open: boolean, takeDrag: Input['takeDrag']): Flight {
  const { wall: motion, reducedMotion: calm } = useTheme();
  const screen = useWindowDimensions();
  const [was, setWas] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  if (was !== open) {
    setWas(open);
    if (open) setSource(sourceNow());
  }
  const latest = useLatest<Input>({ source, calm, motion, screen, takeDrag });
  const [flight] = useState(() => createFlight(() => latest.current));
  useEffect(() => () => flight.stop(), [flight]);
  return flight;
}
