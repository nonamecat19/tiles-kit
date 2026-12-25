<script lang="ts">
  import Checkbox from '../controls/Checkbox.svelte';
  import type { ListTaskProps } from './row.js';
  import RowBody from './RowBody.svelte';

  let {
    checked = $bindable(),
    indeterminate = $bindable(false),
    note,
    end,
    children,
    ...rest
  }: ListTaskProps = $props();
</script>

<li>
  <label data-part="row">
    <Checkbox {...rest} bind:checked bind:indeterminate /><RowBody {note} {end} {children} />
  </label>
</li>
