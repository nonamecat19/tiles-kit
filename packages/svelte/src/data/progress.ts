import { progress } from '@tile-kit/components';
import type { ProgressOptions } from '@tile-kit/components';

export const createProgress = (el: HTMLElement, options: ProgressOptions) => progress(el, options);
