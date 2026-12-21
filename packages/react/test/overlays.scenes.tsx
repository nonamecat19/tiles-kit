import { StrictMode, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Button,
  Confirm,
  Dialog,
  Disclosure,
  Menu,
  MenuCheck,
  MenuGroup,
  MenuItem,
  MenuRadio,
  Popover,
  Tooltip,
} from '../src/index';
import type { MenuApi, PopoverApi } from '../src/index';

const page = globalThis as unknown as { log?: string[] };
const log = (text: string) => void (page.log ??= []).push(text);

function Scene() {
  const [state, setState] = useState({ round: 0, refuse: false, busy: false, extra: false });
  const [grid, setGrid] = useState(false);
  const [order, setOrder] = useState('name');
  const [filter, setFilter] = useState(false);
  const [asking, setAsking] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [more, setMore] = useState(false);
  const menu = useRef<MenuApi>(null);
  const popover = useRef<PopoverApi>(null);
  useLayoutEffect(() => {
    Object.assign(window, {
      menu,
      popover,
      set: (patch: Partial<typeof state>) => flushSync(() => setState((old) => ({ ...old, ...patch }))),
      showFilter: (open: boolean) => flushSync(() => setFilter(open)),
    });
  }, []);
  return (
    <>
      <Menu
        trigger={<Button key={state.round}>More</Button>}
        api={menu}
        className="mine"
        onOpenChange={(open) => log(`menu ${open}`)}
      >
        <MenuItem onClick={() => setAsking(true)} danger icon={<svg viewBox="0 0 24 24" aria-hidden="true" />}>
          Delete
        </MenuItem>
        <MenuItem disabled onClick={() => log('disabled')} note="Not now">
          Copy
        </MenuItem>
        <MenuItem as="a" href="#help" end="F1">
          Help
        </MenuItem>
        {state.extra && <MenuItem>Extra</MenuItem>}
        <hr />
        <MenuCheck
          checked={grid}
          onCheckedChange={(next) => {
            log(`grid ${next}`);
            if (!state.refuse) setGrid(next);
          }}
        >
          Grid
        </MenuCheck>
        <MenuGroup label="Order">
          {['name', 'date'].map((one) => (
            <MenuRadio key={one} checked={order === one} onClick={() => setOrder(one)}>
              By {one}
            </MenuRadio>
          ))}
        </MenuGroup>
      </Menu>
      <Tooltip text="Settings" label>
        <Button icon popoverTarget="settings">
          <svg viewBox="0 0 24 24" aria-hidden="true" />
        </Button>
      </Tooltip>
      <Menu id="settings">
        <MenuItem>Size</MenuItem>
      </Menu>
      <Popover
        trigger={<Button>Filter</Button>}
        title="Filters"
        open={filter}
        api={popover}
        onOpenChange={(open) => {
          log(`filter ${open}`);
          if (!state.refuse) setFilter(open);
        }}
      >
        <button type="button" onClick={() => setFilter(false)}>
          Done
        </button>
      </Popover>
      <Button onClick={() => setSheet(true)}>Sheet</Button>
      <Dialog open={sheet} onClose={() => setSheet(false)} title="Room" side="end" closeLabel="Close">
        text
      </Dialog>
      <Confirm
        open={asking}
        title="Delete the wall?"
        confirmLabel="Delete now"
        danger
        busy={state.busy}
        onConfirm={() => {
          log('confirm');
          setAsking(false);
        }}
        onCancel={() => {
          log('cancel');
          setAsking(false);
        }}
      >
        It cannot be undone.
      </Confirm>
      <Disclosure title="First" note="1" defaultOpen onOpenChange={(open) => log(`first ${open}`)}>
        first text
      </Disclosure>
      <Disclosure
        title="Second"
        open={more}
        onOpenChange={(open) => {
          log(`second ${open}`);
          if (!state.refuse) setMore(open);
        }}
      >
        second text
      </Disclosure>
    </>
  );
}

export const scene = (
  <StrictMode>
    <Scene />
  </StrictMode>
);
