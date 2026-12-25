<script lang="ts">
  import {
    Avatar,
    Badge,
    Button,
    Card,
    Chip,
    Divider,
    Dot,
    Empty,
    Header,
    Kbd,
    Loading,
    Notice,
    Skeleton,
    Spinner,
    Stat,
  } from '../../src/index';
  import { log, show, useScene } from './scene.svelte';

  const scene = useScene({ kind: 'error' as 'warning' | 'error' });
  let pressed = $state(false);
  let picked = $state(false);
  let skills = $state(['React', 'Vue']);
  const seen: Record<string, string | undefined> = {};
  show({ refs: () => [seen['badge'], seen['card']] });
</script>

{#snippet plus()}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>{/snippet}

<main style="display:grid;gap:12px">
  <Header level={1} title="Jobs" note="Two new today" id="page">
    {#snippet actions()}<Button>Refresh</Button>{/snippet}
  </Header>
  <Header title="Saved" id="section" />
  <p>
    <Badge
      {@attach (el) => {
        seen['badge'] = (el as HTMLElement).dataset['tk'];
      }}
      id="active"
      kind="done"
      look="soft"
      class="mine"
    >
      Active
    </Badge>
    <Badge id="count">3</Badge>
    <Dot label="Healthy" kind="done" />
    <Kbd>K</Kbd>
  </p>
  <p>
    <Chip {pressed} onclick={() => (pressed = !pressed)}>Remote</Chip>
    <Chip pressed={false} disabled onclick={() => log('disabled')}>Office</Chip>
    {#each skills as skill (skill)}
      <Chip removeLabel={`Remove ${skill}`} onRemove={() => (skills = skills.filter((one) => one !== skill))}>
        {skill}
      </Chip>
    {/each}
    <Chip id="still">{#snippet icon()}<Avatar name="Ann Lee" aria-hidden />{/snippet}Ann</Chip>
  </p>
  <p>
    <Avatar name="Ann Mary Lee" id="ann" />
    <Avatar name="Єва" id="eva" tone="b" scale="l" />
    <Avatar name="Broken" src="data:image/png;base64,AAAA" id="broken" />
    <Avatar
      name="Good"
      src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
      id="good"
    />
    <Avatar icon={plus} square id="icon" />
  </p>
  <Card title="Kitchen" note="Four tiles" footer="Today" level={4} id="plain">
    {#snippet actions()}<Button icon aria-label="Add" />{/snippet}
    Text
  </Card>
  <Card id="bare">{#snippet actions()}<Button>Only an action</Button>{/snippet}</Card>
  <Card
    {@attach (el) => {
      seen['card'] = el.localName;
    }}
    title="Pick me"
    note="Note"
    pressed={picked}
    onclick={() => (picked = !picked)}
  >
    Body
  </Card>
  <Card href="#job" title="Job" current>Text</Card>
  <Divider id="line" />
  <Divider label="or" id="or" />
  <Stat caption="Applied" value="128" delta="12%" trend="down" icon={plus} id="stat" />
  <Stat caption="Seen" value="4" delta="same" id="same" />
  <Spinner label="Searching" />
  <Spinner label="Hidden words" hideLabel />
  <Loading label="Loading jobs" />
  <Loading label="Loading people"><Skeleton shape="circle" scale="s" /></Loading>
  <Notice kind={scene.kind} title="Could not load" id="notice">
    {#snippet actions()}<Button look="line" scale="s" onclick={() => log('retry')}>Retry</Button>{/snippet}
    Check the network
  </Notice>
  <Notice kind="done" word="Готово" id="done">Saved</Notice>
  <Empty title="No jobs yet" level={3} icon={plus} id="empty">
    {#snippet actions()}<Button>Search</Button>{/snippet}
    Try fewer filters
  </Empty>
</main>
