<script lang="ts">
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
  } from '../../src/index';
  import { log, show, useScene } from './scene.svelte';

  const scene = useScene({ round: 0, refuse: false, busy: false, extra: false, filter: false });
  let grid = $state(false);
  let order = $state('name');
  let asking = $state(false);
  let sheet = $state(false);
  let more = $state(false);
  let menu = $state.raw<ReturnType<typeof Menu>>();
  let popover = $state.raw<ReturnType<typeof Popover>>();
  show({ menu: () => menu, popover: () => popover });
</script>

{#snippet svg()}<svg viewBox="0 0 24 24" aria-hidden="true"></svg>{/snippet}

<Menu bind:this={menu} class="mine" onOpenChange={(open) => log(`menu ${open}`)}>
  {#snippet trigger(props)}{#key scene.round}<Button {...props}>More</Button>{/key}{/snippet}
  <MenuItem onclick={() => (asking = true)} danger icon={svg}>Delete</MenuItem>
  <MenuItem disabled onclick={() => log('disabled')} note="Not now">Copy</MenuItem>
  <MenuItem href="#help" end="F1">Help</MenuItem>
  {#if scene.extra}<MenuItem>Extra</MenuItem>{/if}
  <hr />
  <MenuCheck
    bind:checked={
      () => grid,
      (next) => {
        log(`grid ${next}`);
        if (!scene.refuse) grid = next;
      }
    }
  >
    Grid
  </MenuCheck>
  <MenuGroup label="Order">
    {#each ['name', 'date'] as one (one)}
      <MenuRadio checked={order === one} onclick={() => (order = one)}>By {one}</MenuRadio>
    {/each}
  </MenuGroup>
</Menu>
<Tooltip text="Settings" label>
  {#snippet children(tip)}<Button icon popovertarget="settings" {...tip}>{@render svg()}</Button>{/snippet}
</Tooltip>
<Menu id="settings"><MenuItem>Size</MenuItem></Menu>
<Popover
  bind:this={popover}
  title="Filters"
  bind:open={
    () => scene.filter,
    (next) => {
      log(`filter ${next}`);
      if (!scene.refuse) scene.filter = next;
    }
  }
>
  {#snippet trigger(props)}<Button {...props}>Filter</Button>{/snippet}
  <button type="button" onclick={() => (scene.filter = false)}>Done</button>
</Popover>
<Button onclick={() => (sheet = true)}>Sheet</Button>
<Dialog bind:open={sheet} title="Room" side="end" closeLabel="Close">text</Dialog>
<Confirm
  bind:open={asking}
  title="Delete the wall?"
  confirmLabel="Delete now"
  danger
  busy={scene.busy}
  onConfirm={() => {
    log('confirm');
    asking = false;
  }}
  onCancel={() => log('cancel')}
>
  It cannot be undone.
</Confirm>
<Disclosure title="First" note="1" defaultOpen onOpenChange={(open) => log(`first ${open}`)}>first text</Disclosure>
<Disclosure
  title="Second"
  bind:open={
    () => more,
    (next) => {
      log(`second ${next}`);
      if (!scene.refuse) more = next;
    }
  }
>
  second text
</Disclosure>
