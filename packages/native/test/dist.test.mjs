import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const code = (name) => readFileSync(new URL(name, dist), 'utf8');
const alone = (source) => import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const specs = [
  { id: 'a', size: { w: 2, h: 2 }, cut: { br: { w: 1, h: 1 } } },
  { id: 'b', size: { w: 1, h: 1 }, slot: 'a' },
  { id: 'c', size: { w: 4, h: 1 } },
];

test('both entries import without window', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  assert.equal(typeof globalThis.document, 'undefined');
  const engine = await import('@tiles-kit/native');
  const worklet = await import('@tiles-kit/native/worklet');
  assert.equal(engine.pack([{ id: 'a', w: 2, h: 1 }], 4).rows, 1);
  for (const name of Object.keys(worklet)) assert.equal(typeof engine[name], typeof worklet[name], name);
});

test('the worklet file starts with its directive', () => {
  assert.match(code('worklet.js'), /^(['"])worklet\1;/);
});

test('each file works alone, and the worklet moves a wall like the whole engine', async () => {
  const engine = await alone(code('index.js'));
  const worklet = await alone(code('worklet.js'));
  const settings = engine.resolveSettings({});
  const plans = [1152, 600].map((width) => engine.plan({ specs, width, settings, model: engine.createModel() }));
  const drawn = [engine, worklet].map((motion) => {
    const state = motion.createMotion();
    motion.retarget(state, plans[0], settings, { jump: true });
    const out = [motion.frames(state, settings)];
    motion.retarget(state, plans[1], settings);
    while (motion.step(state, 1 / 60, settings) && out.length < 1000) out.push(motion.frames(state, settings));
    assert.equal(state.moving, false);
    return JSON.stringify(out);
  });
  assert.ok(JSON.parse(drawn[0]).length > 10);
  assert.equal(drawn[1], drawn[0]);
});

function isolate(source) {
  const listed = /export \{([^}]*)\};?\s*$/;
  const names = listed.exec(source)[1].trim();
  assert.doesNotMatch(names, / as /);
  const context = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false } });
  vm.runInContext(`${source.replace(listed, '')}\nglobalThis.api = { ${names} };`, context);
  return (name, state, ...rest) => {
    const args = JSON.stringify([state, ...rest]);
    const call = `const args = JSON.parse(${JSON.stringify(args)});
      const result = api[${JSON.stringify(name)}](...args);
      JSON.stringify({ state: args[0] ?? null, result: result ?? null });`;
    return JSON.parse(
      vm.runInContext(`(() => { ${call.replace('JSON.stringify({', 'return JSON.stringify({')} })()`, context),
    );
  };
}

test('the worklet runs in an empty context, with its state copied in and out on every call', async () => {
  const engine = await alone(code('index.js'));
  const call = isolate(code('worklet.js'));
  const settings = engine.resolveSettings({ nest: 'inset', stagger: 14 });
  const [wide, narrow] = [1152, 600].map((width) =>
    engine.plan({ specs, width, settings, model: engine.createModel() }),
  );
  const here = engine.createMotion();
  let there = call('createMotion').result;
  let frames = 0;
  const both = (name, ...rest) => {
    const mine = engine[name](here, ...rest);
    const other = call(name, there, ...rest);
    there = other.state;
    assert.deepEqual(other.result, JSON.parse(JSON.stringify(mine ?? null)), name);
    return mine;
  };
  const run = (limit) => {
    for (let i = 0; i < limit; i++, frames++) {
      const on = both('step', 1 / 60, settings);
      both('frames', settings);
      if (!on) return;
    }
  };
  both('retarget', wide, settings, { jump: true });
  both('frames', settings);
  both('retarget', narrow, settings);
  run(20);
  both('pickUp', both('hitTile', 20, 20), 20, 20);
  both('dragTo', 300, 240, 0);
  run(10);
  both('drop', settings);
  run(500);
  assert.equal(there.moving, false);
  assert.ok(frames > 30);
});

test('every worklet is defined after the helpers it captures', () => {
  const source = code('worklet.js').replace(/^\/\/.*$/gm, '');
  const parts = source.split(/^(?=(?:function|const|var|let) )/m).slice(1);
  parts.push(parts.pop().replace(/^export [^]*$/m, ''));
  const names = parts.map((part) => /^\w+ (\w+)/.exec(part)[1]);
  assert.ok(names.includes('step') && names.includes('retarget'));
  assert.equal(new Set(names).size, names.length);
  parts.forEach((part, i) => {
    const later = names.slice(i + 1).filter((name) => new RegExp(`(?<![.\\w])${name}\\b(?!:)`).test(part));
    const own = later.filter((name) => !new RegExp(`(?:const|let) (?:\\{[^}]*\\b)?${name}\\b`).test(part));
    assert.deepEqual(own, [], names[i]);
  });
});

const COMPONENTS =
  'Avatar Badge Bars Button Calendar Card Checkbox Chip Choices ColorField ColorPicker Confirm DateField Dialog DialogClose Disclosure Divider Donut Dot Empty Field FileInput FitText Grid Header Heading Icon Image Input Kbd List ListRow ListTask Loading Menu MenuCheck MenuGroup MenuItem MenuRadio Notice Notifications Popover Pressable Progress Radio Range Rating Ring Row Scope Screen Search Select Sheet Skeleton Slider Spinner Stack Stat Stepper Surface Switch Tabs Tags Text Textarea Theme Tile TimeField Tooltip Wall WallError fade useNotifications useTheme'.split(
    ' ',
  );
const OUTSIDE = ['@tiles-kit/themes', 'react', 'react-native', 'react-native-svg', 'react/jsx-runtime'];

test('the engine files import nothing', () => {
  for (const name of ['index.js', 'worklet.js'])
    assert.doesNotMatch(code(name), /^import |\bfrom ['"]|\brequire\(/m, name);
});

test('the components are one file for the client with the listed names and peers', () => {
  const source = code('components.js');
  assert.match(source, /^(['"])use client\1;/);
  const names = /export \{([^}]*)\};?\s*$/
    .exec(source)[1]
    .split(',')
    .map((name) => name.trim().split(' as ').at(-1));
  assert.deepEqual(names.sort(), [...COMPONENTS].sort());
  const from = [...source.matchAll(/^import [^;]*?from ['"](.+?)['"];/gms)].map(([, name]) => name);
  assert.deepEqual([...new Set(from)].sort(), OUTSIDE);
  assert.doesNotMatch(source, /\brequire\(|\bimport\(/);
});

test('types are emitted for every entry', () => {
  const files = readdirSync(new URL('types/', dist));
  assert.ok(files.includes('index.d.ts') && files.includes('worklet.d.ts') && files.includes('components'));
});

test('the types work for a consumer with either module resolution', () => {
  const tsc = fileURLToPath(new URL('../../../node_modules/.bin/tsc', import.meta.url));
  for (const config of ['', '.node', '.components', '.components.node'].map((name) => `tsconfig${name}.json`))
    execFileSync(tsc, ['-p', fileURLToPath(new URL(`consumer/${config}`, import.meta.url))], { stdio: 'pipe' });
});
