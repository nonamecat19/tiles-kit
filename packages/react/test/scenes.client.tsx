import { Scene } from './scenes';
import { start } from './start';

const { story = '', strict } = document.body.dataset;
start(<Scene name={story} strict={strict === 'true'} />);
