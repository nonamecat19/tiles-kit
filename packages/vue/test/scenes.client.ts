import { Scene } from './scenes';
import { start } from './start';

start(Scene, { name: document.body.dataset['story']! });
