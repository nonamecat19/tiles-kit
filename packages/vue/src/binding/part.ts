import type {
  Component,
  ComponentPublicInstance,
  EmitsOptions,
  EmitsToProps,
  ExtractPublicPropTypes,
  PublicProps,
  SlotsType,
} from 'vue';

export type Slot<S = Record<never, never>> = (scope: S) => any;

type Own<O, E extends EmitsOptions> = ExtractPublicPropTypes<O> & EmitsToProps<E>;

export type Props<O, N = unknown, E extends EmitsOptions = Record<never, never>> = Own<O, E> & Omit<N, keyof Own<O, E>>;

export type PartInstance<P, S extends object, X> = ComponentPublicInstance<
  {},
  {},
  {},
  {},
  {},
  {},
  {},
  {},
  false,
  any,
  {},
  SlotsType<S>
> & { $props: P & PublicProps } & X;

export type Part<P, S extends object = {}, X = {}> = new (props: P & PublicProps) => PartInstance<P, S, X>;

export type As = string | Component;
export interface AnyTag {
  href?: string | undefined;
  target?: string | undefined;
  rel?: string | undefined;
}

export interface Control<E extends HTMLElement = HTMLElement> {
  readonly element: E;
}
