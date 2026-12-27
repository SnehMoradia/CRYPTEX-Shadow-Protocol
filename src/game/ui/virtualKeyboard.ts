export function renderVirtualKeyboardHtml(targetSelector: string, mode: 'alpha' | 'numeric' = 'alpha'): string {
  if (mode === 'numeric') {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'BACK', '0', 'ENTER'];
    return `
      <div class="vkb vkb-numeric" data-vkb-target="${targetSelector}" aria-label="Touch numeric keypad">
        ${keys
          .map(
            (k) =>
              `<button type="button" class="vkb-key ${k === 'ENTER' ? 'vkb-enter' : ''}" data-vkb-key="${k}">${
                k === 'BACK' ? 'Del' : k === 'ENTER' ? 'Submit' : k
              }</button>`,
          )
          .join('')}
      </div>
    `;
  }

  const rows = [
    '1234567890'.split(''),
    'QWERTYUIOP'.split(''),
    'ASDFGHJKL'.split(''),
    ['BACK', ...'ZXCVBNM'.split(''), 'SPACE'],
  ];

  return `
    <div class="vkb" data-vkb-target="${targetSelector}" aria-label="On-screen touch keyboard">
      ${rows
        .map(
          (row) => `<div class="vkb-row">
            ${row
              .map((k) => {
                const label = k === 'BACK' ? 'Del' : k === 'SPACE' ? 'Space' : k;
                const cls = k === 'BACK' || k === 'SPACE' ? 'vkb-key vkb-wide' : 'vkb-key';
                return `<button type="button" class="${cls}" data-vkb-key="${k}">${label}</button>`;
              })
              .join('')}
          </div>`,
        )
        .join('')}
    </div>
  `;
}

export function applyVirtualKey(input: HTMLInputElement, key: string, onSubmit?: () => void): void {
  if (key === 'BACK') {
    input.value = input.value.slice(0, -1);
  } else if (key === 'SPACE') {
    input.value += ' ';
  } else if (key === 'ENTER') {
    onSubmit?.();
    return;
  } else {
    input.value += key;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
