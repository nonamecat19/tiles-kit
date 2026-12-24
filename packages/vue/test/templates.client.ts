import { start } from './start';
import { TEMPLATES } from './templates';

start(TEMPLATES[document.body.dataset['story']!]!);
