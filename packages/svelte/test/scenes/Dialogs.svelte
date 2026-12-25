<script lang="ts">
  import { Button, Dialog, DialogClose, Field, Input } from '../../src/index';
  import { log } from './scene.svelte';

  let open = $state(false);
  let shown = $state(true);
</script>

<section id="dialogs">
  <Button onclick={() => (open = true)}>Rename</Button>
  {#if shown}
    <Dialog
      bind:open
      title="Name this wall"
      onClose={(value) => log(`close ${value || 'none'}`)}
      onSubmit={(event) => {
        if (new FormData(event.target).get('wall') === 'bad') event.preventDefault();
      }}
    >
      {#snippet actions()}
        <DialogClose value="cancel">Cancel</DialogClose>
        <Button type="submit" value="save">Save</Button>
      {/snippet}
      <Field label="Wall name"><Input name="wall" required /></Field>
      <Button onclick={() => (open = false)}>From code</Button>
      <Button onclick={() => (shown = false)}>Unmount</Button>
    </Dialog>
  {/if}
</section>
