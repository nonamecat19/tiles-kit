<script lang="ts">
  import {
    Button,
    Dialog,
    DialogClose,
    Field,
    Input,
    Menu,
    MenuItem,
    Tooltip,
    useNotifications,
  } from '@tiles-kit/svelte';

  let { name = $bindable() }: { name: string } = $props();
  let draft = $state('');
  let open = $state(false);
  const { show } = useNotifications();

  function ask() {
    draft = name;
    open = true;
  }
  function save() {
    name = draft;
    show({ title: 'Wall renamed', text: draft, kind: 'done' });
  }
</script>

<Menu>
  {#snippet trigger(props)}<Button {...props}>Wall</Button>{/snippet}
  <MenuItem onclick={ask}>Rename</MenuItem>
</Menu>
<Tooltip text="Everyone with the link sees it">
  {#snippet children(props)}<Button {...props} look="soft">Share</Button>{/snippet}
</Tooltip>
<Dialog bind:open title="Name this wall" onSubmit={save}>
  <Field label="Wall name" hint="Up to 40 characters">
    <Input bind:value={draft} required maxlength={40} autocomplete="off" />
  </Field>
  {#snippet actions()}
    <DialogClose>Cancel</DialogClose>
    <Button type="submit">Save</Button>
  {/snippet}
</Dialog>
