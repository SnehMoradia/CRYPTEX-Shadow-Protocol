import {
  ALPHABET,
  MORSE_MAP,
  atbash,
  base64Decode,
  binaryDecode,
  buildSubstitutionAlphabet,
  caesarShift,
  hexDecode,
  morseDecode,
  substitutionDecode,
  vigenereDecode,
} from '../ciphers';
import type { CipherType } from '../types';

export interface CipherHelperState {
  activeTool: CipherType;
  sampleInput: string;
  shift: number;
  vigenereKey: string;
  subKeyword: string;
}

export function renderCipherHelperHtml(state: CipherHelperState): string {
  const tabs: { id: CipherType; label: string }[] = [
    { id: 'caesar', label: 'Caesar' },
    { id: 'atbash', label: 'Atbash' },
    { id: 'vigenere', label: 'Vigenère' },
    { id: 'substitution', label: 'Subst.' },
    { id: 'morse', label: 'Morse' },
    { id: 'binary', label: 'Binary' },
    { id: 'hex', label: 'Hex' },
    { id: 'base64', label: 'Base64' },
  ];

  const tabHtml = tabs
    .map(
      (t) =>
        `<button type="button" class="tool-tab ${state.activeTool === t.id ? 'active' : ''}" data-helper-tab="${t.id}">${t.label}</button>`,
    )
    .join('');

  const preview = computeHelperPreview(state);
  let controls = '';

  if (state.activeTool === 'caesar') {
    const shifted = caesarShift(ALPHABET, state.shift);
    controls = `
      <div class="helper-row">
        <label for="helper-shift">Shift backward: <strong class="mono accent-cyan">-${state.shift}</strong></label>
        <input id="helper-shift" type="range" min="1" max="25" value="${state.shift}" data-helper-shift />
      </div>
      <div class="alpha-strip mono" aria-label="Caesar alphabet mapping">
        <div class="alpha-row"><span class="muted">CT</span>${ALPHABET.split('').map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="alpha-row"><span class="accent-cyan">PT</span>${caesarShift(ALPHABET, -state.shift).split('').map((c) => `<span>${c}</span>`).join('')}</div>
      </div>
      <div class="helper-note">Tip: Shifting forward by +${state.shift} maps A to ${shifted[0]}.</div>
    `;
  } else if (state.activeTool === 'atbash') {
    controls = `
      <div class="alpha-strip mono" aria-label="Atbash mirror mapping">
        <div class="alpha-row"><span class="muted">IN</span>${ALPHABET.split('').map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="alpha-row"><span class="accent-cyan">OUT</span>${atbash(ALPHABET).split('').map((c) => `<span>${c}</span>`).join('')}</div>
      </div>
    `;
  } else if (state.activeTool === 'vigenere') {
    controls = `
      <div class="helper-row">
        <label for="helper-vig-key">Keyword</label>
        <input id="helper-vig-key" class="field-input mono" type="text" maxlength="16" value="${escapeAttr(state.vigenereKey)}" placeholder="e.g. KEY" data-helper-vig-key />
      </div>
    `;
  } else if (state.activeTool === 'substitution') {
    const keyAlpha = buildSubstitutionAlphabet(state.subKeyword || 'SHADOW');
    controls = `
      <div class="helper-row">
        <label for="helper-sub-key">Key Alphabet Keyword</label>
        <input id="helper-sub-key" class="field-input mono" type="text" maxlength="26" value="${escapeAttr(state.subKeyword)}" placeholder="e.g. SHADOW" data-helper-sub-key />
      </div>
      <div class="alpha-strip mono">
        <div class="alpha-row"><span class="muted">CT</span>${keyAlpha.split('').map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="alpha-row"><span class="accent-green">PT</span>${ALPHABET.split('').map((c) => `<span>${c}</span>`).join('')}</div>
      </div>
    `;
  } else if (state.activeTool === 'morse') {
    const cells = Object.entries(MORSE_MAP)
      .slice(0, 26)
      .map(([ch, code]) => `<div class="morse-cell"><strong>${ch}</strong><span class="mono">${code}</span></div>`)
      .join('');
    controls = `<div class="morse-grid">${cells}</div>`;
  }

  return `
    <div class="cipher-helper">
      <div class="tool-tabs" role="tablist" aria-label="Cipher decoder tools">${tabHtml}</div>
      ${controls}
      <div class="helper-io">
        <label class="field-label" for="helper-input">Ciphertext Sandbox</label>
        <input id="helper-input" class="field-input mono" type="text" value="${escapeAttr(state.sampleInput)}" placeholder="Paste encrypted text here to test decoding..." data-helper-input />
        <div class="helper-output">
          <span class="muted">Preview Output</span>
          <div class="helper-output-val mono" data-helper-output>${escapeHtml(preview || '—')}</div>
          ${preview ? `<button type="button" class="btn-ghost-sm" data-helper-copy>Use as Answer</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

export function computeHelperPreview(state: CipherHelperState): string {
  const input = state.sampleInput.trim();
  if (!input) return '';
  try {
    switch (state.activeTool) {
      case 'caesar':
        return caesarShift(input, -state.shift);
      case 'atbash':
        return atbash(input);
      case 'vigenere':
        return vigenereDecode(input, state.vigenereKey || 'KEY');
      case 'substitution':
        return substitutionDecode(input, buildSubstitutionAlphabet(state.subKeyword || 'SHADOW'));
      case 'morse':
        return morseDecode(input);
      case 'binary':
        return binaryDecode(input);
      case 'hex':
        return hexDecode(input);
      case 'base64':
        return base64Decode(input);
    }
  } catch {
    return '';
  }
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function escapeAttr(str: string): string {
  return escapeHtml(str).replace(/'/g, '&#39;');
}
