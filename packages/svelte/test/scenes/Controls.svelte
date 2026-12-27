<script lang="ts">
  import { masonry } from '@tiles-kit/themes';
  import { Choices, Field, FileInput, Radio, Range, Rating, Search, Stepper, Tags, Theme } from '../../src/index';
  import type { RangeValue } from '../../src/index';
  import { log, useScene } from './scene.svelte';

  const scene = useScene({
    guests: 2 as number | null,
    pay: [20, 80] as RangeValue,
    skills: ['React', 'Salt, sea'] as readonly string[],
    query: 'tiles',
    stars: 0,
    error: null as string | null,
    refuse: false,
    name: 'skills',
  });
  const change = <K extends keyof typeof scene>(key: K, value: (typeof scene)[K] | undefined) => {
    log(`${key} ${JSON.stringify(value)}`);
    if (!scene.refuse) scene[key] = value!;
  };
</script>

<Theme theme={masonry} mode="light">
  <form id="form">
    <Field label="Guests" hint="Up to 9" error={scene.error}>
      <Stepper min={0} max={9} bind:value={() => scene.guests, (next) => change('guests', next)} />
    </Field>
    <Field label="Pay" hint="Per month" error={scene.error}>
      <Range
        gap={10}
        step={5}
        bind:value={() => scene.pay, (next) => change('pay', next)}
        format={(value) => `${value} k`}
        name="pay"
      />
    </Field>
    <Field label="Skills" hint="Press Enter" error={scene.error}>
      <Tags name={scene.name} bind:value={() => scene.skills, (next) => change('skills', next)} />
    </Field>
    <Field label="Rooms" hint="Any order">
      <Tags name="rooms" defaultValue={['Hall']} onValueChange={(rooms) => log(`rooms ${rooms.join()}`)} />
    </Field>
    <Field label="Find" hint="By name" error={scene.error}>
      <Search bind:value={() => scene.query, (next) => change('query', next)} />
    </Field>
    <Field label="Taste" hint="One to five" error={scene.error}>
      <Rating empty="No rating" bind:value={() => scene.stars, (next) => change('stars', next)} />
    </Field>
    <Field label="Photos" hint="JPEG" error={scene.error}><FileInput look="drop" multiple name="photos" /></Field>
    <Rating readOnly value={3.5} words={(value) => `Rated ${value}`} />
    <Choices legend="View" look="segments" hideLegend scale="s">
      <Radio name="view" value="day" defaultChecked>Day</Radio>
      <Radio name="view" value="week">Week</Radio>
    </Choices>
  </form>
</Theme>
