import { useState } from 'react';
import {
  Badge,
  Button,
  Dialog,
  DialogClose,
  Header,
  List,
  ListRow,
  ListTask,
  Menu,
  MenuItem,
  Notifications,
  Progress,
  Screen,
  Theme,
  useNotifications,
} from '@tiles-kit/native/components';
import { masonry } from '@tiles-kit/themes';

function Budget() {
  const [asking, setAsking] = useState(false);
  const { show } = useNotifications();
  const close = (value: string) => {
    setAsking(false);
    if (value === 'delete') show({ title: 'Budget deleted', kind: 'done' });
  };
  return (
    <Screen
      header={
        <Header
          title="Budget"
          note="December"
          actions={
            <Menu label="Budget" trigger={<Button look="soft">More</Button>}>
              <MenuItem danger onPress={() => setAsking(true)}>
                Delete
              </MenuItem>
            </Menu>
          }
        />
      }
    >
      <Progress label="Food" value={284.5} max={400} />
      <List>
        <ListRow note="Monthly" end="120.00" onPress={() => {}}>
          Rent
        </ListRow>
        <ListRow end={<Badge kind="warning">Late</Badge>}>Internet</ListRow>
        <ListTask>Pay the school</ListTask>
      </List>
      <Dialog
        open={asking}
        onClose={close}
        title="Delete the budget?"
        actions={
          <>
            <DialogClose>Cancel</DialogClose>
            <DialogClose look="hot" value="delete">
              Delete
            </DialogClose>
          </>
        }
      >
        It cannot be restored.
      </Dialog>
    </Screen>
  );
}

export const App = () => (
  <Theme theme={masonry} mode="system" page>
    <Notifications>
      <Budget />
    </Notifications>
  </Theme>
);
