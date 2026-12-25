import { start } from './start';
import { SCENES } from './forms.scenes';

void start(SCENES[document.body.dataset['story']!]!);
