import { start } from './start';
import { SCENES } from './mirror.scenes';

void start(SCENES[document.body.dataset['story']!]!);
