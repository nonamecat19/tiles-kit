import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogClose,
  Field,
  Input,
  List,
  ListRow,
  Notifications,
  Tabs,
  Tooltip,
  useNotifications,
} from '@tiles-kit/react';

function Rename({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const { show } = useNotifications();

  return (
    <>
      <Tooltip text="Everyone with the link sees it">
        <Button tone="b" onClick={() => setOpen(true)}>
          Rename
        </Button>
      </Tooltip>
      <Dialog
        open={open}
        title="Name this wall"
        onClose={() => setOpen(false)}
        onSubmit={(event) => {
          const next = String(new FormData(event.target as HTMLFormElement).get('wall'));
          onRename(next);
          show({ title: 'Wall renamed', text: next, kind: 'done' });
        }}
        actions={
          <>
            <DialogClose>Cancel</DialogClose>
            <Button type="submit">Save</Button>
          </>
        }
      >
        <Field label="Wall name" hint="Up to 40 characters">
          <Input name="wall" required maxLength={40} defaultValue={name} autoComplete="off" />
        </Field>
      </Dialog>
    </>
  );
}

export function Settings() {
  const [name, setName] = useState('Kitchen');

  return (
    <Notifications>
      <Tabs
        label="Wall settings"
        items={[
          { id: 'name', label: 'Name', content: <Rename name={name} onRename={setName} /> },
          {
            id: 'people',
            label: 'People',
            content: (
              <List aria-label="People">
                <ListRow note="Owner">Ann</ListRow>
                <ListRow note="Can look">Max</ListRow>
              </List>
            ),
          },
        ]}
      />
      <p>Current name: {name}</p>
    </Notifications>
  );
}
