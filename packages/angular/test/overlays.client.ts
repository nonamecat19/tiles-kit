import { start } from './start';
import { SCENES } from './overlays.scenes';

void start(SCENES[document.body.dataset['story']!]!);
