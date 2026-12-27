import { progressView } from '@tiles-kit/components';
import type { BarsItem, ProgressOptions } from '@tiles-kit/components';

export function barShares(data: readonly BarsItem[], max?: number | undefined): number[] {
  const top = Math.max(1e-9, max ?? 0, ...data.map((item) => item.value ?? 0));
  return data.map((item) => Math.max(0, item.value ?? 0) / top);
}

export interface ProgressLook {
  value: number | undefined;
  max: number;
  share: number | null;
  text: string | undefined;
}

export function progressLook(options: ProgressOptions): ProgressLook {
  const isCertain = options.locale !== undefined || typeof options.format === 'function';
  const { value, max, share, text } = progressView(options);
  return { value: value ?? undefined, max, share, text: isCertain ? text : undefined };
}
