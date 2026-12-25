import { SCENES } from './scenes/index';
import { start } from './start';

const [scene, props] = SCENES[document.body.dataset['story']!]!;
start(scene, props);
