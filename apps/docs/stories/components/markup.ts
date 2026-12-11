export const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>';
export const SEARCH =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4.500 4.500"></path></svg>';

let count = 0;
export const unique = (name: string) => `${name}-${++count}`;

export const dialogHtml = (
  id: string,
  options: { tone?: string; scale?: string; body?: string; confirm?: string } = {},
) => `<dialog id="${id}" data-tk="dialog" data-tone="${options.tone ?? 'c'}"${options.scale && options.scale !== 'm' ? ` data-scale="${options.scale}"` : ''}>
  <form method="dialog" data-part="panel">
    <h2 data-part="title">Name this wall</h2>
    ${options.body ?? '<p data-part="text">Anyone with the link sees this name.</p>'}
    <div data-part="actions">
      <button type="button" data-tk="button" data-look="line" commandfor="${id}" command="close" value="cancel">Cancel</button>
      <button data-tk="button" value="save">${options.confirm ?? 'Save'}</button>
    </div>
  </form>
</dialog>`;

export const openButton = (id: string, text = 'Name the wall', look = 'data-tone="b"') =>
  `<button type="button" data-tk="button" ${look} commandfor="${id}" command="show-modal">${text}</button>`;

export const NAME_FIELD = `<div data-tk="field">
      <label>Wall name</label>
      <input data-tk="input" name="wall" required maxlength="40" placeholder="Kitchen" autocomplete="off">
      <p data-part="hint">Up to 40 characters</p>
    </div>`;
