import { StrictMode, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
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
} from '../src/index';

const log = (text: string) => void ((globalThis as unknown as { log?: string[] }).log ??= []).push(text);

const PLUS = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const Link = ({ href, children, ...rest }: { href: string; children?: ReactNode; className?: string }) => (
  <a data-router="" href={href} {...rest}>
    {children}
  </a>
);

function Parts() {
  const [pressed, setPressed] = useState(false);
  const [picked, setPicked] = useState(false);
  const [skills, setSkills] = useState(['React', 'Vue']);
  const [kind, setKind] = useState<'warning' | 'error'>('error');
  const badge = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    Object.assign(window, {
      refs: () => [badge.current?.dataset['tk'], card.current?.localName],
      setKind: (next: 'warning' | 'error') => flushSync(() => setKind(next)),
    });
  }, []);
  return (
    <main style={{ display: 'grid', gap: 12 }}>
      <Header level={1} title="Jobs" note="Two new today" actions={<Button>Refresh</Button>} id="page" />
      <Header title="Saved" id="section" />
      <p>
        <Badge ref={badge} id="active" kind="done" look="soft" className="mine">
          Active
        </Badge>
        <Badge id="count">3</Badge>
        <Dot label="Healthy" kind="done" />
        <Kbd>K</Kbd>
      </p>
      <p>
        <Chip pressed={pressed} onClick={() => setPressed(!pressed)}>
          Remote
        </Chip>
        <Chip pressed={false} disabled onClick={() => log('disabled')}>
          Office
        </Chip>
        {skills.map((skill) => (
          <Chip
            key={skill}
            removeLabel={`Remove ${skill}`}
            onRemove={() => setSkills(skills.filter((one) => one !== skill))}
          >
            {skill}
          </Chip>
        ))}
        <Chip id="still" icon={<Avatar name="Ann Lee" aria-hidden />}>
          Ann
        </Chip>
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
        <Avatar icon={PLUS} square id="icon" />
      </p>
      <Card
        title="Kitchen"
        note="Four tiles"
        actions={<Button icon aria-label="Add" />}
        footer="Today"
        level={4}
        id="plain"
      >
        Text
      </Card>
      <Card actions={<Button>Only an action</Button>} id="bare" />
      <Card ref={card} title="Pick me" note="Note" pressed={picked} onClick={() => setPicked(!picked)}>
        Body
      </Card>
      <Card as={Link} href="#job" title="Job" current>
        Text
      </Card>
      <Divider id="line" />
      <Divider label="or" id="or" />
      <Stat caption="Applied" value="128" delta="12%" trend="down" icon={PLUS} id="stat" />
      <Stat caption="Seen" value="4" delta="same" id="same" />
      <Spinner label="Searching" />
      <Spinner label="Hidden words" hideLabel />
      <Loading label="Loading jobs" />
      <Loading label="Loading people">
        <Skeleton shape="circle" scale="s" />
      </Loading>
      <Notice
        kind={kind}
        title="Could not load"
        actions={
          <Button look="line" scale="s" onClick={() => log('retry')}>
            Retry
          </Button>
        }
        id="notice"
      >
        Check the network
      </Notice>
      <Notice kind="done" word="Готово" id="done">
        Saved
      </Notice>
      <Empty title="No jobs yet" level={3} icon={PLUS} actions={<Button>Search</Button>} id="empty">
        Try fewer filters
      </Empty>
    </main>
  );
}

export const DisplayScene = () => (
  <StrictMode>
    <Parts />
  </StrictMode>
);
