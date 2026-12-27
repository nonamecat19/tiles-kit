import { progress } from '@tiles-kit/components';
import type { ProgressOptions } from '@tiles-kit/components';

export const createProgress = (el: HTMLElement, options: ProgressOptions) => progress(el, options);
