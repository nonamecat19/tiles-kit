import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import type { Scale, Tone } from '@tile-kit/components';

export interface AvatarProps extends Omit<ComponentProps<'span'>, 'children'> {
  name?: string | undefined;
  src?: string | undefined;
  initials?: string | undefined;
  icon?: ReactNode;
  square?: boolean | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

const initialsOf = (name: string) => {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return ends
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
};

function Photo({ src }: { src: string }) {
  const photo = useRef<HTMLImageElement>(null);
  const [isBroken, setBroken] = useState(false);
  useLayoutEffect(() => {
    let isLive = true;
    photo.current?.decode().catch(() => isLive && setBroken(true));
    return () => {
      isLive = false;
    };
  }, []);
  return isBroken ? null : <img ref={photo} src={src} alt="" />;
}

export function Avatar({
  name,
  src,
  initials = initialsOf(name ?? ''),
  icon,
  square,
  tone,
  scale,
  ...rest
}: AvatarProps): ReactElement {
  const naming = name ? { role: 'img', 'aria-label': name } : { 'aria-hidden': true };
  return (
    <span
      {...naming}
      {...rest}
      data-tk="avatar"
      data-square={square ? '' : undefined}
      data-tone={tone}
      data-scale={scale}
    >
      {icon ?? <span aria-hidden="true">{initials}</span>}
      {src && <Photo key={src} src={src} />}
    </span>
  );
}
