import { start } from './start';
import { SCENES } from './display.scenes';

void start(SCENES[document.body.dataset['story']!]!);
