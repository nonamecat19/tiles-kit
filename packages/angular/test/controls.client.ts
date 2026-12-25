import { start } from './start';
import { SCENES } from './controls.scenes';

void start(SCENES[document.body.dataset['story']!]!);
