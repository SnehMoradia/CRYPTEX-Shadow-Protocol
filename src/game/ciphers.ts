import type { CipherLayer, CipherType } from './types';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const CIPHER_META: Record<
  CipherType,
  {
    name: string;
    short: string;
    category: string;
    summary: string;
    example: string;
  }
> = {
  caesar: {
    name: 'Caesar Cipher',
    short: 'Caesar',
    category: 'Shift',
    summary: 'Shifts every letter forward in the alphabet by a fixed number (1–25).',
    example: 'HELLO (+3) -> KHOOR',
  },
  atbash: {
    name: 'Atbash Cipher',
    short: 'Atbash',
    category: 'Mirror',
    summary: 'Reverses the alphabet so A swaps with Z, B with Y, C with X, and so on.',
    example: 'SHADOW -> HSZWLD',
  },
  vigenere: {
    name: 'Vigenère Cipher',
    short: 'Vigenère',
    category: 'Polyalphabetic',
    summary: 'Applies a repeating keyword whose letters define each position’s shift (A=0..Z=25).',
    example: 'SIGNAL + KEY -> CMEXEP',
  },
  substitution: {
    name: 'Substitution Cipher',
    short: 'Substitution',
    category: 'Monoalphabetic',
    summary: 'Maps every letter A–Z to a unique scrambled 26-letter key alphabet.',
    example: 'Each plaintext letter consistently maps to one cipher letter.',
  },
  morse: {
    name: 'Morse Code',
    short: 'Morse',
    category: 'Signal Encoding',
    summary: 'Represents letters and digits using dots (.) and dashes (-), with / between words.',
    example: 'SOS -> ... --- ...',
  },
  binary: {
    name: 'Binary Code',
    short: 'Binary',
    category: 'Base-2 ASCII',
    summary: 'Encodes each character as an 8-bit base-2 byte corresponding to its ASCII code.',
    example: 'A (65) -> 01000001',
  },
  hex: {
    name: 'Hexadecimal',
    short: 'Hex',
    category: 'Base-16 ASCII',
    summary: 'Encodes each ASCII character as a 2-digit hexadecimal value (0–9, A–F).',
    example: 'A (65) -> 41',
  },
  base64: {
    name: 'Base64',
    short: 'Base64',
    category: 'Binary-to-Text',
    summary: 'Groups bytes into 6-bit symbols mapped to A–Z, a–z, 0–9, +, / with = padding.',
    example: 'NODE -> Tk9ERQ==',
  },
};

export const CIPHER_TYPES: CipherType[] = [
  'caesar',
  'atbash',
  'vigenere',
  'substitution',
  'morse',
  'binary',
  'hex',
  'base64',
];

export const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

const REVERSE_MORSE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([char, code]) => [code, char]),
);

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function normalizeAnswer(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, ' ');
}

export function caesarShift(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(((code - 65 + s) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(((code - 97 + s) % 26) + 97);
    } else {
      out += text[i];
    }
  }
  return out;
}

export function atbash(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(90 - (code - 65));
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(122 - (code - 97));
    } else {
      out += text[i];
    }
  }
  return out;
}

export function vigenereEncode(text: string, key: string): string {
  const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '');
  if (!cleanKey) return text;
  let keyIdx = 0;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      const shift = cleanKey.charCodeAt(keyIdx % cleanKey.length) - 65;
      out += String.fromCharCode(((code - 65 + shift) % 26) + 65);
      keyIdx++;
    } else if (code >= 97 && code <= 122) {
      const shift = cleanKey.charCodeAt(keyIdx % cleanKey.length) - 65;
      out += String.fromCharCode(((code - 97 + shift) % 26) + 97);
      keyIdx++;
    } else {
      out += text[i];
    }
  }
  return out;
}

export function vigenereDecode(text: string, key: string): string {
  const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '');
  if (!cleanKey) return text;
  let keyIdx = 0;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      const shift = cleanKey.charCodeAt(keyIdx % cleanKey.length) - 65;
      out += String.fromCharCode(((code - 65 - shift + 26) % 26) + 65);
      keyIdx++;
    } else if (code >= 97 && code <= 122) {
      const shift = cleanKey.charCodeAt(keyIdx % cleanKey.length) - 65;
      out += String.fromCharCode(((code - 97 - shift + 26) % 26) + 97);
      keyIdx++;
    } else {
      out += text[i];
    }
  }
  return out;
}

export function buildSubstitutionAlphabet(keyword: string): string {
  const seen = new Set<string>();
  const result: string[] = [];
  const source = `${keyword.toUpperCase()}${ALPHABET}`;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch >= 'A' && ch <= 'Z' && !seen.has(ch)) {
      seen.add(ch);
      result.push(ch);
    }
  }
  return result.join('');
}

export function substitutionEncode(text: string, keyAlphabet: string): string {
  const map = keyAlphabet.toUpperCase();
  if (map.length !== 26) return text;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += map[code - 65];
    } else if (code >= 97 && code <= 122) {
      out += map[code - 97].toLowerCase();
    } else {
      out += text[i];
    }
  }
  return out;
}

export function substitutionDecode(text: string, keyAlphabet: string): string {
  const map = keyAlphabet.toUpperCase();
  if (map.length !== 26) return text;
  const inv: Record<string, string> = {};
  for (let i = 0; i < 26; i++) {
    inv[map[i]] = ALPHABET[i];
  }
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const upper = ch.toUpperCase();
    if (inv[upper]) {
      out += ch === upper ? inv[upper] : inv[upper].toLowerCase();
    } else {
      out += ch;
    }
  }
  return out;
}

export function morseEncode(text: string): string {
  return text
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .map((word) =>
      word
        .split('')
        .map((ch) => MORSE_MAP[ch] ?? '')
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
    .join(' / ');
}

export function morseDecode(morse: string): string {
  return morse
    .trim()
    .split(/\s*\/\s*/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .map((symbol) => REVERSE_MORSE_MAP[symbol] ?? '')
        .join(''),
    )
    .filter(Boolean)
    .join(' ');
}

export function binaryEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return Array.from(bytes)
    .map((b) => b.toString(2).padStart(8, '0'))
    .join(' ');
}

export function binaryDecode(binary: string): string {
  const parts = binary
    .trim()
    .split(/[\s,]+/)
    .filter((p) => /^[01]{1,8}$/.test(p));
  if (parts.length === 0) return '';
  const bytes = new Uint8Array(parts.map((p) => parseInt(p, 2)));
  return new TextDecoder().decode(bytes);
}

export function hexEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

export function hexDecode(hex: string): string {
  const compact = hex.replace(/[^0-9A-Fa-f]/g, '');
  if (compact.length < 2 || compact.length % 2 !== 0) return '';
  const bytes = new Uint8Array(compact.length / 2);
  for (let i = 0; i < compact.length; i += 2) {
    bytes[i / 2] = parseInt(compact.slice(i, i + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

export function base64Encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    out += BASE64_CHARS[b0 >> 2];
    out += BASE64_CHARS[((b0 & 0x03) << 4) | (b1 >> 4)];
    out += hasB1 ? BASE64_CHARS[((b1 & 0x0f) << 2) | (b2 >> 6)] : '=';
    out += hasB2 ? BASE64_CHARS[b2 & 0x3f] : '=';
  }
  return out;
}

export function base64Decode(encoded: string): string {
  const clean = encoded.replace(/[^A-Za-z0-9+/=]/g, '');
  if (clean.length === 0 || clean.length % 4 !== 0) return '';
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = BASE64_CHARS.indexOf(clean[i]);
    const c1 = BASE64_CHARS.indexOf(clean[i + 1]);
    const c2 = clean[i + 2] === '=' ? -1 : BASE64_CHARS.indexOf(clean[i + 2]);
    const c3 = clean[i + 3] === '=' ? -1 : BASE64_CHARS.indexOf(clean[i + 3]);
    if (c0 < 0 || c1 < 0) return '';
    bytes.push((c0 << 2) | (c1 >> 4));
    if (c2 >= 0) bytes.push(((c1 & 0x0f) << 4) | (c2 >> 2));
    if (c3 >= 0) bytes.push(((c2 & 0x03) << 6) | c3);
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

export function encodeLayer(text: string, layer: CipherLayer): string {
  switch (layer.type) {
    case 'caesar':
      return caesarShift(text, layer.shift ?? 3);
    case 'atbash':
      return atbash(text);
    case 'vigenere':
      return vigenereEncode(text, layer.key ?? 'KEY');
    case 'substitution':
      return substitutionEncode(text, layer.alphabet ?? buildSubstitutionAlphabet('SHADOW'));
    case 'morse':
      return morseEncode(text);
    case 'binary':
      return binaryEncode(text);
    case 'hex':
      return hexEncode(text);
    case 'base64':
      return base64Encode(text);
  }
}

export function decodeLayer(text: string, layer: CipherLayer): string {
  switch (layer.type) {
    case 'caesar':
      return caesarShift(text, -(layer.shift ?? 3));
    case 'atbash':
      return atbash(text);
    case 'vigenere':
      return vigenereDecode(text, layer.key ?? 'KEY');
    case 'substitution':
      return substitutionDecode(text, layer.alphabet ?? buildSubstitutionAlphabet('SHADOW'));
    case 'morse':
      return morseDecode(text);
    case 'binary':
      return binaryDecode(text);
    case 'hex':
      return hexDecode(text);
    case 'base64':
      return base64Decode(text);
  }
}

export function encodeLayers(text: string, layers: CipherLayer[]): string {
  let result = text;
  for (const layer of layers) {
    result = encodeLayer(result, layer);
  }
  return result;
}

export function decodeLayers(text: string, layers: CipherLayer[]): string {
  let result = text;
  for (let i = layers.length - 1; i >= 0; i--) {
    result = decodeLayer(result, layers[i]);
  }
  return result;
}

export function checkCipherAnswer(
  submitted: string,
  expected: string,
  identifyRequired: boolean,
  selectedType: CipherType | null,
  expectedType: CipherType,
): { ok: boolean; messageOk: boolean; typeOk: boolean } {
  const messageOk = normalizeAnswer(submitted) === normalizeAnswer(expected);
  const typeOk = !identifyRequired || selectedType === expectedType;
  return { ok: messageOk && typeOk, messageOk, typeOk };
}

export function formatLayerSummary(layer: CipherLayer): string {
  switch (layer.type) {
    case 'caesar':
      return `Caesar (+${layer.shift ?? 3})`;
    case 'atbash':
      return 'Atbash';
    case 'vigenere':
      return `Vigenère (key: ${layer.key ?? 'KEY'})`;
    case 'substitution':
      return 'Substitution';
    case 'morse':
      return 'Morse Code';
    case 'binary':
      return 'Binary (8-bit ASCII)';
    case 'hex':
      return 'Hexadecimal';
    case 'base64':
      return 'Base64';
  }
}
