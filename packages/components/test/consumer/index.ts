import '@tiles-kit/components/css';
import { dialog, field, mount, notifications } from '@tiles-kit/components';
import type { Dialog, NotificationMessage } from '@tiles-kit/components';

export const box: Dialog = dialog('#box', { dismiss: false });
export const answer: Promise<string> = box.ask();
notifications({ place: 'top' }).show({ title: 'Saved', kind: 'done' });
mount().destroy();
field('#mail').setError('Taken');

// @ts-expect-error
dialog('#box', { dismis: false });
// @ts-expect-error
notifications({ place: 'middle' });
// @ts-expect-error
export const message: NotificationMessage = { text: 'no title' };
// @ts-expect-error
field('#mail').setError(5);
