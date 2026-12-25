import { start } from './start';
import { SCENES } from './wall.scenes';

void start(SCENES[document.body.dataset['story']!]!);
