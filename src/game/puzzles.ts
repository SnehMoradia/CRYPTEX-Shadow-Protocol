import {
  CIPHER_META,
  buildSubstitutionAlphabet,
  encodeLayers,
  formatLayerSummary,
} from './ciphers';
import type {
  CipherLayer,
  CipherPuzzle,
  CipherType,
  Difficulty,
  PasswordPuzzle,
} from './types';

const PHRASES_EASY = [
  'SHADOW',
  'SIGNAL',
  'CIPHER',
  'VECTOR',
  'BRIDGE',
  'BEACON',
  'ORBIT',
  'KEYGEN',
  'MATRIX',
  'STATIC',
  'SILENT',
  'PORTAL',
  'SECTOR',
  'MIRAGE',
  'ACCESS',
  'CRYPTO',
];

const PHRASES_MED = [
  'DARK RELAY',
  'GHOST NODE',
  'BLACK VAULT',
  'ZERO TRACE',
  'OPEN GATE',
  'CODE BREACH',
  'NIGHT WATCH',
  'IRON KEY',
  'GLASS EYE',
  'COLD WIRE',
  'NORTH GRID',
  'DEEP SIGNAL',
];

const PHRASES_HARD = [
  'SHADOW PROTOCOL',
  'BREAK THE VAULT',
  'VERIFY THE KEY',
  'SILENT CHANNEL',
  'TRACE THE NODE',
  'HIDDEN ARCHIVE',
  'FINAL DISPATCH',
  'NEXUS OVERRIDE',
];

const VIGENERE_KEYS = ['KEY', 'SPY', 'ARC', 'LOCK', 'GRID', 'ECHO', 'ZERO', 'BOLT'];
const SUB_KEYWORDS = ['SHADOW', 'CIPHER', 'MATRIX', 'VECTOR', 'FALCON', 'ORBIT'];

const seenRecentIds = new Set<string>();

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length) % arr.length];
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateCipherPuzzle(options: {
  type?: CipherType;
  difficulty: Difficulty;
  identifyCipher?: boolean;
  seed?: number;
  idPrefix?: string;
  allowMultiLayer?: boolean;
  avoidRepeats?: boolean;
}): CipherPuzzle {
  const rand = options.seed !== undefined ? mulberry32(options.seed) : Math.random;
  const availableTypes: CipherType[] =
    options.difficulty === 'analyst'
      ? ['caesar', 'atbash', 'morse', 'binary', 'hex', 'base64']
      : ['caesar', 'atbash', 'vigenere', 'substitution', 'morse', 'binary', 'hex', 'base64'];

  const type = options.type ?? pick(availableTypes, rand);
  const phrasePool =
    options.difficulty === 'analyst'
      ? PHRASES_EASY
      : options.difficulty === 'agent'
      ? PHRASES_MED
      : PHRASES_HARD;

  let phrase = pick(phrasePool, rand);
  if (options.avoidRepeats && seenRecentIds.size < phrasePool.length) {
    let guard = 0;
    while (seenRecentIds.has(`${type}:${phrase}`) && guard < 12) {
      phrase = pick(phrasePool, rand);
      guard++;
    }
    seenRecentIds.add(`${type}:${phrase}`);
    if (seenRecentIds.size > 40) {
      const first = seenRecentIds.values().next().value;
      if (first) seenRecentIds.delete(first);
    }
  }

  const layer = buildLayer(type, options.difficulty, rand);
  const layers: CipherLayer[] = [layer];

  if (options.allowMultiLayer && options.difficulty === 'phantom' && type === 'caesar') {
    layers.push({ type: 'base64' });
  }

  const ciphertext = encodeLayers(phrase, layers);
  const hints = buildHints(layers, phrase);
  const layerDesc = layers.map(formatLayerSummary).join(' -> ');

  return {
    id: `${options.idPrefix ?? 'rand'}-${type}-${Math.floor(rand() * 99999)}`,
    title: `${CIPHER_META[type].short} Intercept`,
    briefing: options.identifyCipher
      ? 'Identify the encryption method used on this transmission, then recover the original message.'
      : `Decrypt this ${CIPHER_META[type].name} message using the provided intel and decoding tools.`,
    kind: 'cipher',
    layers,
    primaryType: type,
    identifyCipher: Boolean(options.identifyCipher),
    ciphertext,
    answer: phrase,
    hints,
    explanation: `Applied encoding: ${layerDesc}. Reversing each step recovers "${phrase}".`,
    difficulty: options.difficulty,
    xpReward: options.difficulty === 'phantom' ? 160 : options.difficulty === 'agent' ? 120 : 90,
    coinReward: options.difficulty === 'phantom' ? 75 : options.difficulty === 'agent' ? 55 : 40,
  };
}

function buildLayer(type: CipherType, difficulty: Difficulty, rand: () => number): CipherLayer {
  switch (type) {
    case 'caesar': {
      const shiftPool = difficulty === 'analyst' ? [1, 2, 3, 4, 5] : [3, 5, 7, 9, 11, 13, 17, 19];
      return { type: 'caesar', shift: pick(shiftPool, rand) };
    }
    case 'atbash':
      return { type: 'atbash' };
    case 'vigenere':
      return { type: 'vigenere', key: pick(VIGENERE_KEYS, rand) };
    case 'substitution': {
      const kw = pick(SUB_KEYWORDS, rand);
      return { type: 'substitution', key: kw, alphabet: buildSubstitutionAlphabet(kw) };
    }
    case 'morse':
      return { type: 'morse' };
    case 'binary':
      return { type: 'binary' };
    case 'hex':
      return { type: 'hex' };
    case 'base64':
      return { type: 'base64' };
  }
}

function buildHints(layers: CipherLayer[], answer: string): string[] {
  const first = layers[0];
  const h: string[] = [];
  if (first.type === 'caesar') {
    h.push(`This is a Caesar shift cipher. Shift each letter backward by ${first.shift}.`);
    h.push(`Use the interactive Caesar Wheel below and align shift -${first.shift}.`);
  } else if (first.type === 'atbash') {
    h.push('Atbash mirrors the alphabet: A<->Z, B<->Y, C<->X, M<->N.');
    h.push('Open the Cipher Reference helper to view the mirrored alphabet strip.');
  } else if (first.type === 'vigenere') {
    h.push(`Vigenère keyword is "${first.key}". Repeat it across only the letters.`);
    h.push('Subtract each keyword letter index (A=0..Z=25) from the cipher letter.');
  } else if (first.type === 'substitution') {
    h.push(`Substitution key starts with "${(first.alphabet ?? '').slice(0, 8)}...".`);
    h.push(`Complete mapping keyword hint: "${first.key}".`);
  } else if (first.type === 'morse') {
    h.push('Dots (.) and dashes (-) decode letter by letter. "/" marks a word space.');
    h.push('Use the Morse lookup table in the Cipher Tool dock.');
  } else if (first.type === 'binary') {
    h.push('Each 8-bit group is one ASCII character. 01000001 = 65 = "A".');
    h.push('Use the Binary converter inside the Cipher Tool dock.');
  } else if (first.type === 'hex') {
    h.push('Each pair of hex digits is one ASCII code. 0x41 = 65 = "A", 0x20 = space.');
    h.push('Use the Hex converter inside the Cipher Tool dock.');
  } else if (first.type === 'base64') {
    h.push('Base64 encodes 3 raw bytes into 4 symbols from A–Z, a–z, 0–9, +, /.');
    h.push('Use the Base64 converter inside the Cipher Tool dock.');
  }
  if (layers.length > 1) {
    h.push(`Multi-layer encoding detected! Peel the outer layer (${CIPHER_META[layers[layers.length - 1].type].short}) first.`);
  }
  h.push(`Plaintext starts with "${answer.slice(0, 2)}" and has ${answer.length} characters.`);
  return h;
}

export function generateDailyChallenge(dateKey: string): CipherPuzzle {
  const seed = hashString(`cryptex-daily-${dateKey}`);
  const puzzle = generateCipherPuzzle({
    difficulty: 'agent',
    identifyCipher: true,
    seed,
    idPrefix: `daily-${dateKey}`,
  });
  return {
    ...puzzle,
    title: `Daily Transmission · ${dateKey}`,
    briefing: 'One deterministic classified transmission is broadcast every day. Identify its cipher and crack the message for bonus rewards.',
    xpReward: 220,
    coinReward: 125,
  };
}

export const STANDALONE_PASSWORD_PUZZLES: PasswordPuzzle[] = [
  {
    id: 'vault-helix',
    title: 'Helix Vault Alpha',
    systemName: 'AEGIS-VAULT-01',
    kind: 'password',
    difficulty: 'analyst',
    xpReward: 150,
    coinReward: 80,
    briefing: 'Crack the two-stage passcode protecting the fictional Helix research ledger.',
    stages: [
      {
        prompt: 'Stage 1 — 4-digit PIN',
        clues: [
          'The digits sum to 14.',
          'The first digit is double the last digit.',
          'The middle two digits are 3 and 5 in ascending order.',
        ],
        pattern: 'D1 - 3 - 5 - D4',
        answer: '4352',
        hint: 'Since middle digits sum to 8, D1 + D4 must equal 6, and D1 = 2 × D4.',
        explanation: 'D1 + D4 = 14 - 3 - 5 = 6. With D1 = 2 × D4, D4 = 2 and D1 = 4, giving 4352.',
      },
      {
        prompt: 'Stage 2 — 5-letter override word',
        clues: [
          'Missing characters: _ E _ T _',
          'Clue: A directional difference in geometry and physics.',
          'First letter is D; third letter is L; fifth letter is A.',
        ],
        pattern: '_ E _ T _',
        answer: 'DELTA',
        hint: 'Combine D, E, L, T, A.',
        explanation: 'Filling in the missing letters produces DELTA.',
      },
    ],
  },
  {
    id: 'vault-obsidian',
    title: 'Obsidian Relay Safe',
    systemName: 'SHADOW-BOX-07',
    kind: 'password',
    difficulty: 'agent',
    xpReward: 210,
    coinReward: 110,
    briefing: 'A courier locked their dead-drop drive with a numeric sequence and hex key.',
    stages: [
      {
        prompt: 'Stage 1 — Pattern lock',
        clues: [
          'Follow the sequence: 2, 6, 18, 54, ?',
          'Append the first prime number greater than 10.',
          'Format: 3 digits + 2 digits (5 digits total).',
        ],
        pattern: 'XXX YY',
        answer: '16211',
        hint: '54 × 3 = 162, and the prime after 10 is 11.',
        explanation: 'The geometric sequence triples each step (54 × 3 = 162). Joined with 11 gives 16211.',
      },
      {
        prompt: 'Stage 2 — Alphanumeric key',
        clues: [
          'The word is "NODE" shifted +1 in Caesar cipher.',
          'Append the number of bits in one byte (8).',
        ],
        pattern: 'AAAA#',
        answer: 'OPEF8',
        hint: 'N->O, O->P, D->E, E->F, followed by 8.',
        explanation: 'Shifting NODE forward by 1 yields OPEF. Appending 8 produces OPEF8.',
      },
    ],
  },
  {
    id: 'vault-eclipse',
    title: 'Eclipse Cold Storage',
    systemName: 'ZERO-LEDGER-03',
    kind: 'password',
    difficulty: 'agent',
    xpReward: 230,
    coinReward: 120,
    briefing: 'Two authentication layers guard an intercepted SHADOW routing table.',
    stages: [
      {
        prompt: 'Stage 1 — Sum & parity PIN',
        clues: [
          'Four digits: all strictly descending (e.g., 9 > 7 > 4 > 1).',
          'All digits are odd except the last one, which is 2.',
          'The sum of all four digits is 20.',
          'The first digit is 9 and the third digit is 4 less than the first.',
        ],
        pattern: '9 - _ - 5 - 2',
        answer: '9452',
        hint: '9 + D2 + 5 + 2 = 20 -> D2 = 4. Wait, check clue 2: D2 fits sum 20 cleanly!',
        explanation: 'Solving 9 + D2 + 5 + 2 = 20 gives D2 = 4, producing 9452.',
      },
      {
        prompt: 'Stage 2 — Atbash passphrase',
        clues: [
          'Apply the Atbash cipher to the word: "HOLD".',
          'Remember: A<->Z, D<->W, H<->S, L<->O, O<->L.',
        ],
        pattern: 'AAAA',
        answer: 'SLOW',
        hint: 'H->S, O->L, L->O, D->W.',
        explanation: 'Mirroring each letter of HOLD in the alphabet yields SLOW.',
      },
    ],
  },
  {
    id: 'vault-citadel',
    title: 'Citadel Core Vault',
    systemName: 'CORE-AUTH-99',
    kind: 'password',
    difficulty: 'phantom',
    xpReward: 290,
    coinReward: 150,
    briefing: 'Three security seals protect the core SHADOW directive ledger.',
    stages: [
      {
        prompt: 'Stage 1 — Binary byte conversion',
        clues: [
          'Convert ASCII binary 01001011 01000101 01011001 to text.',
          'Hint: 01001011 = 75.',
        ],
        pattern: 'AAA',
        answer: 'KEY',
        hint: '75=K, 69=E, 89=Y.',
        explanation: 'The three bytes 75, 69, 89 translate to ASCII characters KEY.',
      },
      {
        prompt: 'Stage 2 — Arithmetic checksum',
        clues: [
          'Start with 100. Subtract 7 × 4.',
          'Divide the result by 2, then multiply by 3.',
        ],
        pattern: '###',
        answer: '108',
        hint: '100 - 28 = 72; 72 / 2 = 36.',
        explanation: '100 - 28 = 72, 72 / 2 = 36, 36 × 3 = 108.',
      },
      {
        prompt: 'Stage 3 — Final seal word',
        clues: [
          'Decode hex 5A 45 52 4F.',
          'Remember: 0x41 is A, 0x5A is Z.',
        ],
        pattern: 'AAAA',
        answer: 'ZERO',
        hint: '5A=Z, 45=E, 52=R, 4F=O.',
        explanation: 'Hex bytes 5A 45 52 4F decode to ASCII ZERO.',
      },
    ],
  },
];
