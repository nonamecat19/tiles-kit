<script lang="ts">
  import { masonry } from '@tiles-kit/themes';
  import { Donut, Theme } from '../../src/index';
  import { log, useScene } from './scene.svelte';

  const DATA = [
    { label: 'Rent', value: 600, id: 'r' },
    { label: 'Food', value: 300, id: 'f', tone: 'b' as const },
    { label: 'Lost', value: null, id: 'l' },
    { label: 'Fun', value: 100, id: 'u' },
  ];
  const scene = useScene({ short: false, pie: false, legend: true, pick: true, shown: true, round: 0 });
  let selected = $state<number | null>(null);
</script>

<Theme theme={masonry} style="padding:20px">
  {#if scene.shown}
    <Donut
      id="spending"
      class="mine"
      label="Spending"
      data={scene.short ? DATA.slice(0, 2) : DATA}
      look={scene.pie ? 'pie' : undefined}
      legend={scene.legend}
      center={{ value: '1,000', label: 'in May' }}
      format={(value) => `${value} USD`}
      {selected}
      onSelect={scene.pick
        ? ({ id }, index) => {
            log(`${id}${index} round ${scene.round}`);
            selected = index;
          }
        : undefined}
      scale="s"
    />
  {/if}
  <Donut label="Nothing" data={[]} empty="No spending" locale="en" />
</Theme>
