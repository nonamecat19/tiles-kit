<script lang="ts">
  import {
    Checkbox,
    Field,
    Input,
    Radio,
    Range,
    Rating,
    Search,
    Select,
    Slider,
    Stepper,
    Tags,
    Textarea,
  } from '../../src/index';
</script>

<form id="form">
  <Field label="Text"><Input name="text" defaultValue="a" /></Field>
  <Field label="Note"><Textarea name="note" defaultValue="b" /></Field>
  <Field label="Query"><Search name="query" defaultValue="c" /></Field>
  <Field label="Room">
    <Select name="room" defaultValue="study">
      <option value="hall">Hall</option><option value="study">Study</option>
    </Select>
  </Field>
  <Field label="Level"><Slider name="level" defaultValue={20} /></Field>
  <Field label="Guests"><Stepper name="guests" defaultValue={2} /></Field>
  <Field label="Pay"><Range name="pay" defaultValue={[20, 80]} /></Field>
  <Field label="Tags"><Tags name="tags" defaultValue={['x']} /></Field>
  <Field label="Stars"><Rating name="stars" defaultValue={2} /></Field>
  <Checkbox name="done" value="yes" defaultChecked>Done</Checkbox>
  <Radio name="seam" value="thin" defaultChecked>Thin</Radio>
  <Radio name="seam" value="wide">Wide</Radio>
  <button type="reset">Reset</button>
</form>
