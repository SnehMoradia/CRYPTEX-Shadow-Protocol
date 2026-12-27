import {
  base64Encode,
  buildSubstitutionAlphabet,
  caesarShift,
  encodeLayers,
  hexEncode,
  morseEncode,
} from './ciphers';
import type {
  AnyMission,
  ChapterMeta,
  CipherLayer,
  CipherPuzzle,
  CipherType,
  Difficulty,
  PasswordPuzzle,
  TerminalMission,
} from './types';

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 1,
    title: 'Chapter 1: The First Transmission',
    subtitle: 'Missions 01–10',
    summary: 'Learn the core field ciphers—Caesar, Atbash, Morse, and Binary—to intercept SHADOW’s opening broadcast.',
    accent: '#00D4FF',
  },
  {
    id: 2,
    title: 'Chapter 2: Encrypted Shadows',
    subtitle: 'Missions 11–20',
    summary: 'Decode Hexadecimal, Base64, Vigenère keywords, and monoalphabetic Substitution keys across covert relays.',
    accent: '#2563EB',
  },
  {
    id: 3,
    title: 'Chapter 3: Digital Infiltration',
    subtitle: 'Missions 21–30',
    summary: 'Breach secured servers via the simulated terminal, dissect access logs, and unlock hardened password vaults.',
    accent: '#00FF9C',
  },
  {
    id: 4,
    title: 'Chapter 4: The Hidden Network',
    subtitle: 'Missions 31–40',
    summary: 'Peel multi-layer encryptions and correlate intercepted intelligence to unmask SHADOW’s core relay ring.',
    accent: '#00D4FF',
  },
  {
    id: 5,
    title: 'Chapter 5: Shadow Protocol',
    subtitle: 'Missions 41–50',
    summary: 'Neutralize the mastermind behind SHADOW and recover the final classified directive in Mission 50.',
    accent: '#00FF9C',
  },
];

function makeCipherMission(cfg: {
  num: number;
  chapter: number;
  title: string;
  briefing: string;
  storySnippet: string;
  answer: string;
  layers: CipherLayer[];
  identifyCipher?: boolean;
  difficulty: Difficulty;
  hints: string[];
  explanation: string;
}): CipherPuzzle {
  const ciphertext = encodeLayers(cfg.answer, cfg.layers);
  return {
    id: `camp-${String(cfg.num).padStart(2, '0')}`,
    missionNumber: cfg.num,
    chapter: cfg.chapter,
    title: cfg.title,
    briefing: cfg.briefing,
    storySnippet: cfg.storySnippet,
    kind: 'cipher',
    layers: cfg.layers,
    primaryType: cfg.layers[0].type,
    identifyCipher: Boolean(cfg.identifyCipher),
    ciphertext,
    answer: cfg.answer,
    hints: cfg.hints,
    explanation: cfg.explanation,
    difficulty: cfg.difficulty,
    xpReward: 80 + cfg.chapter * 35,
    coinReward: 35 + cfg.chapter * 18,
  };
}

function makePasswordMission(cfg: Omit<PasswordPuzzle, 'id' | 'kind' | 'xpReward' | 'coinReward'> & { num: number }): PasswordPuzzle {
  const ch = cfg.chapter ?? 1;
  return {
    ...cfg,
    id: `camp-${String(cfg.num).padStart(2, '0')}`,
    missionNumber: cfg.num,
    kind: 'password',
    xpReward: 120 + ch * 40,
    coinReward: 55 + ch * 20,
  };
}

function makeTerminalMission(cfg: Omit<TerminalMission, 'id' | 'kind' | 'xpReward' | 'coinReward'> & { num: number }): TerminalMission {
  const ch = cfg.chapter ?? 1;
  return {
    ...cfg,
    id: `camp-${String(cfg.num).padStart(2, '0')}`,
    missionNumber: cfg.num,
    kind: 'terminal',
    xpReward: 135 + ch * 45,
    coinReward: 65 + ch * 22,
  };
}

const SUB_KEY_1 = buildSubstitutionAlphabet('SHADOW');
const SUB_KEY_2 = buildSubstitutionAlphabet('CIPHER');
const SUB_KEY_3 = buildSubstitutionAlphabet('VECTOR');
const SUB_KEY_4 = buildSubstitutionAlphabet('FALCON');

export const CAMPAIGN_MISSIONS: AnyMission[] = [
  // ================= CHAPTER 1: THE FIRST TRANSMISSION (1-10) =================
  makeCipherMission({
    num: 1, chapter: 1, title: 'First Intercept',
    briefing: 'Agency radar caught a low-band burst shifted forward by 3 letters. Recover the codename.',
    storySnippet: 'Intercept confirmed. An unknown syndicate calling itself SHADOW has breached Vault Zero.',
    answer: 'SHADOW', layers: [{ type: 'caesar', shift: 3 }], difficulty: 'analyst',
    hints: ['Each letter was shifted +3 positions (A -> D).', 'Shift each letter backward by 3 using the Caesar Wheel.', 'Starts with SH and ends with OW.'],
    explanation: 'Caesar shift +3 turns SHADOW into VKDGRZ. Shifting every letter backward by 3 reveals SHADOW.',
  }),
  makeCipherMission({
    num: 2, chapter: 1, title: 'Offset Relay',
    briefing: 'A second transmission uses a larger Caesar shift of 5. Identify the target site.',
    storySnippet: 'Tracking the beacon leads to an abandoned offshore relay station.',
    answer: 'SIGNAL', layers: [{ type: 'caesar', shift: 5 }], difficulty: 'analyst',
    hints: ['Shift backward by 5 positions.', 'X shifted -5 is S.', '6-letter word meaning a transmission.'],
    explanation: 'Reversing Caesar +5 shifts every letter left by 5 places to recover SIGNAL.',
  }),
  makeCipherMission({
    num: 3, chapter: 1, title: 'Mirror Protocol',
    briefing: 'This note reflects the alphabet back-to-front using Atbash (A <-> Z).',
    storySnippet: 'The message references a hidden courier operating inside our outer perimeter.',
    answer: 'BRIDGE', layers: [{ type: 'atbash' }], difficulty: 'analyst',
    hints: ['A swaps with Z, B swaps with Y, Y swaps with B.', 'Open the Cipher Tools drawer to read the Atbash strip.', 'Starts with BR.'],
    explanation: 'Atbash maps each letter to its mirror position (25 - index), turning YIRWTV into BRIDGE.',
  }),
  makeCipherMission({
    num: 4, chapter: 1, title: 'Pulse Beacon',
    briefing: 'A coastal tower flashed a short Morse code callsign across the bay.',
    storySnippet: 'Our audio team transcribed the dots and dashes before the transmitter shut down.',
    answer: 'ORBIT', layers: [{ type: 'morse' }], difficulty: 'analyst',
    hints: ['Each group separated by a space is one letter.', '--- is O, .-. is R.', 'Open the Morse lookup in Cipher Tools.'],
    explanation: 'Translating each International Morse symbol produces ORBIT.',
  }),
  makeCipherMission({
    num: 5, chapter: 1, title: 'Raw Voltage',
    briefing: 'Low-level binary bytes leaked from a diagnostic port. Convert them from ASCII binary.',
    storySnippet: 'Every 8-bit group matches a standard uppercase ASCII code.',
    answer: 'NODE', layers: [{ type: 'binary' }], difficulty: 'analyst',
    hints: ['01001110 = 78 = N.', 'Use the Binary converter inside Cipher Tools.', '4-letter networking word.'],
    explanation: 'Binary bytes 78, 79, 68, 69 map to ASCII characters NODE.',
  }),
  makeCipherMission({
    num: 6, chapter: 1, title: 'Silent Shift',
    briefing: 'Identify the cipher family first, then decrypt the intercepted sector label.',
    storySnippet: 'SHADOW rotates cipher methods whenever they detect passive listeners.',
    answer: 'VECTOR', layers: [{ type: 'caesar', shift: 7 }], identifyCipher: true, difficulty: 'analyst',
    hints: ['Every character is a single uppercase letter with uniform spacing.', 'It is a classic shift cipher (Caesar +7).', 'Starts with VE.'],
    explanation: 'Identifying Caesar (+7) and shifting backward by 7 yields VECTOR.',
  }),
  makePasswordMission({
    num: 7, chapter: 1, title: 'Relay Gate PIN',
    systemName: 'RELAY-DOOR-01',
    briefing: 'Before accessing the tower logs, crack the 4-digit service door PIN.',
    storySnippet: 'The gate locks behind us—time to read the technician’s sticky-note logic clues.',
    difficulty: 'analyst',
    stages: [
      {
        prompt: 'Enter the 4-digit maintenance PIN',
        clues: [
          'The digits sum to 16.',
          'First and last digits are identical and odd.',
          'Second digit is 2, third digit is 4.',
        ],
        pattern: 'D1 - 2 - 4 - D1',
        answer: '5245',
        hint: '2 + 4 = 6, so the two matching outer digits sum to 10.',
        explanation: '5 + 2 + 4 + 5 = 16, matching every clue -> 5245.',
      },
    ],
  }),
  makeCipherMission({
    num: 8, chapter: 1, title: 'Twin Words',
    briefing: 'Two-word Morse traffic intercepted from the relay rooftop antenna.',
    storySnippet: 'Remember: a forward slash (/) separates words in Morse notation.',
    answer: 'OPEN GATE', layers: [{ type: 'morse' }], difficulty: 'analyst',
    hints: ['First word has 4 letters; second word has 4 letters.', '--- .--. . -. spells OPEN.', 'Second word begins with G (--.).'],
    explanation: 'Decoding both sides of the "/" separator reveals OPEN GATE.',
  }),
  makeTerminalMission({
    num: 9, chapter: 1, title: 'Tower Log Sweep',
    host: 'tower-01.aegis.sim', user: 'analyst',
    briefing: 'The relay tower computer is online. Read the local log to locate the outgoing beacon password.',
    storySnippet: 'Our first live terminal check—only simulated files exist inside this sandbox.',
    objective: 'Inspect tower.log and submit the Base64-decoded passkey.',
    accessCode: 'PORTAL',
    difficulty: 'analyst',
    files: [
      { name: 'README.txt', content: 'Commands: ls, cat tower.log, decode base64 <payload>, submit <code>' },
      { name: 'tower.log', content: '01:02:11 INFO uplink=standby\n01:02:49 WARN outgoing_b64=' + base64Encode('PORTAL') + '\n01:03:02 INFO uplink=closed' },
    ],
    hints: ['Run "cat tower.log".', 'Copy the value after outgoing_b64= and run "decode base64 <value>".', 'Submit the decoded 6-letter word.'],
    explanation: `Decoding ${base64Encode('PORTAL')} from Base64 returns PORTAL.`,
  }),
  makeCipherMission({
    num: 10, chapter: 1, title: 'Chapter 1 Finale: Watchline',
    briefing: 'A mirrored Atbash message confirms the location of SHADOW’s regional archive.',
    storySnippet: 'Chapter 1 complete on decryption—next stop, the encrypted archives of Chapter 2.',
    answer: 'DARK RELAY', layers: [{ type: 'atbash' }], identifyCipher: true, difficulty: 'agent',
    hints: ['Look at how high letters like W, Z, I dominate the text—a sign of Atbash.', 'Mirror every letter A<->Z.', 'Two words: first starts with DA, second with RE.'],
    explanation: 'Reversing Atbash on the two-word message reveals DARK RELAY.',
  }),

  // ================= CHAPTER 2: ENCRYPTED SHADOWS (11-20) =================
  makeCipherMission({
    num: 11, chapter: 2, title: 'Hex Header',
    briefing: 'Packet headers arrived in raw hexadecimal ASCII bytes.',
    storySnippet: 'SHADOW switched to machine encodings to slip past basic text filters.',
    answer: 'CIPHER', layers: [{ type: 'hex' }], difficulty: 'analyst',
    hints: ['Each pair of characters is a base-16 ASCII code (0x41 = A).', 'Use the Hex converter in Cipher Tools.', '6-letter word related to secret writing.'],
    explanation: 'Converting each hexadecimal pair to its ASCII character reveals CIPHER.',
  }),
  makeCipherMission({
    num: 12, chapter: 2, title: 'Encoded Manifest',
    briefing: 'A shipping manifest uses Base64 encoding to conceal the payload name.',
    storySnippet: 'Trailing "=" padding is the unmistakable signature of Base64.',
    answer: 'ARCHIVE', layers: [{ type: 'base64' }], difficulty: 'analyst',
    hints: ['Use the Base64 converter in Cipher Tools.', 'Decoded value is a 7-letter noun.', 'Starts with AR.'],
    explanation: 'Decoding the Base64 string produces ARCHIVE.',
  }),
  makeCipherMission({
    num: 13, chapter: 2, title: 'Keyed Signal',
    briefing: 'First encounter with the Vigenère cipher. Decrypt using the keyword "KEY".',
    storySnippet: 'Unlike Caesar, Vigenère shifts each letter by a different offset.',
    answer: 'SILENT', layers: [{ type: 'vigenere', key: 'KEY' }], difficulty: 'agent',
    hints: ['Keyword repeats K-E-Y-K-E-Y across the 6 letters.', 'K=10, E=4, Y=24. Subtract these from each letter.', 'Use the Vigenère helper in Cipher Tools with key KEY.'],
    explanation: 'Decoding with Vigenère key KEY recovers SILENT.',
  }),
  makeCipherMission({
    num: 14, chapter: 2, title: 'Rotated Thirteen',
    briefing: 'A classic self-inverse Caesar shift of 13 (ROT13).',
    storySnippet: 'ROT13 is its own inverse—applying +13 twice brings back the original text.',
    answer: 'PHANTOM', layers: [{ type: 'caesar', shift: 13 }], identifyCipher: true, difficulty: 'agent',
    hints: ['This is a Caesar cipher shifted by 13.', 'Shift either forward or backward by 13.', 'Starts with PH.'],
    explanation: 'Shifting by 13 positions decrypts the transmission to PHANTOM.',
  }),
  makeCipherMission({
    num: 15, chapter: 2, title: 'Keyed Alphabet',
    briefing: 'A monoalphabetic substitution cipher built from the keyword "SHADOW".',
    storySnippet: 'Each plaintext letter maps consistently to one fixed substitute.',
    answer: 'MIRAGE', layers: [{ type: 'substitution', key: 'SHADOW', alphabet: SUB_KEY_1 }], difficulty: 'agent',
    hints: [`Cipher alphabet begins with ${SUB_KEY_1.slice(0, 10)}.`, 'Use the Substitution helper with keyword SHADOW.', '6-letter word meaning an illusion.'],
    explanation: `Mapping the cipher letters back from ${SUB_KEY_1} to A–Z yields MIRAGE.`,
  }),
  makeCipherMission({
    num: 16, chapter: 2, title: 'Byte Stream',
    briefing: 'Identify the encoding format and decode this 6-letter byte stream.',
    storySnippet: 'Space-separated 8-bit groups carry only 0s and 1s.',
    answer: 'MATRIX', layers: [{ type: 'binary' }], identifyCipher: true, difficulty: 'agent',
    hints: ['Select Binary Code as the cipher type.', 'Use the Binary converter in Cipher Tools.', 'Starts with MA.'],
    explanation: 'Decoding the six 8-bit ASCII binary bytes yields MATRIX.',
  }),
  makePasswordMission({
    num: 17, chapter: 2, title: 'Archive Vault Lock',
    systemName: 'SHADOW-ARCH-02',
    briefing: 'Bypass a two-stage vault guarding encrypted courier rosters.',
    storySnippet: 'The lock expects both a numeric sequence and a short keyword.',
    difficulty: 'agent',
    stages: [
      {
        prompt: 'Stage 1 — Arithmetic code',
        clues: ['Double 19, then add 7.', 'Write the result twice to form a 4-digit code.'],
        pattern: 'XX XX',
        answer: '4545',
        hint: '19 × 2 = 38; 38 + 7 = 45.',
        explanation: 'Repeating 45 twice yields 4545.',
      },
      {
        prompt: 'Stage 2 — Hexadecimal word',
        clues: [`Convert hex "${hexEncode('LOCK')}" to ASCII.`],
        pattern: 'AAAA',
        answer: 'LOCK',
        hint: '4C=L, 4F=O, 43=C, 4B=K.',
        explanation: `Hex bytes ${hexEncode('LOCK')} decode directly to LOCK.`,
      },
    ],
  }),
  makeCipherMission({
    num: 18, chapter: 2, title: 'Double Word Vigenère',
    briefing: 'Decode a two-word field order encrypted with Vigenère keyword "ARC".',
    storySnippet: 'Remember: spaces do not advance the Vigenère keyword index.',
    answer: 'IRON KEY', layers: [{ type: 'vigenere', key: 'ARC' }], difficulty: 'agent',
    hints: ['Use the Vigenère tool with key ARC.', 'First word is a metal.', 'Second word is a 3-letter access item.'],
    explanation: 'Decrypting with keyword ARC while preserving spaces yields IRON KEY.',
  }),
  makeTerminalMission({
    num: 19, chapter: 2, title: 'Hidden Cache Drop',
    host: 'cache-03.shadow.sim', user: 'analyst',
    briefing: 'Locate the hidden dot-file left behind by SHADOW’s courier.',
    storySnippet: 'Standard listings skip hidden files—inspect the full directory.',
    objective: 'Reveal the hidden file, decode its hex string, and submit the access code.',
    accessCode: 'FALCON',
    difficulty: 'agent',
    files: [
      { name: 'notes.txt', content: 'Standard ls hides dotfiles. Try "ls -a".' },
      { name: '.courier', hidden: true, content: 'DROP_HEX=' + hexEncode('FALCON') },
    ],
    hints: ['Type "ls -a" to reveal .courier.', 'Run "cat .courier".', 'Use "decode hex <bytes>" to recover the word.'],
    explanation: `The hidden .courier file stored ${hexEncode('FALCON')}, decoding to FALCON.`,
  }),
  makeCipherMission({
    num: 20, chapter: 2, title: 'Chapter 2 Finale: Ghost Wire',
    briefing: 'Identify the encoding and recover the key phrase leading to SHADOW’s network.',
    storySnippet: 'Base64 wraps the coordinates to the inner infiltration sector.',
    answer: 'COLD WIRE', layers: [{ type: 'base64' }], identifyCipher: true, difficulty: 'agent',
    hints: ['Look at the mixed uppercase/lowercase/digit Base64 alphabet.', 'Use the Base64 converter in Cipher Tools.', 'Two words, 4 letters each.'],
    explanation: 'Decoding Base64 uncovers COLD WIRE.',
  }),

  // ================= CHAPTER 3: DIGITAL INFILTRATION (21-30) =================
  makeTerminalMission({
    num: 21, chapter: 3, title: 'Proxy Entry',
    host: 'proxy-07.shadow.sim', user: 'agent',
    briefing: 'Filter a noisy proxy log to retrieve the Caesar-encrypted entry token.',
    storySnippet: 'We are inside the outer proxy ring.',
    objective: 'Find the SHADOW line in proxy.log and decode the Caesar shift of 4.',
    accessCode: 'BREACH',
    difficulty: 'agent',
    files: [
      { name: 'proxy.log', content: 'INFO 200 ok\nINFO 200 ok\nALERT SHADOW_KEY=' + caesarShift('BREACH', 4) + ' SHIFT=4\nINFO 204 ok' },
      { name: 'hint.txt', content: 'Try: grep SHADOW proxy.log' },
    ],
    hints: ['Run "grep SHADOW proxy.log".', 'Use "decode caesar <key> 4".', '6-letter word meaning breaking in.'],
    explanation: `${caesarShift('BREACH', 4)} shifted backward by 4 becomes BREACH.`,
  }),
  makePasswordMission({
    num: 22, chapter: 3, title: 'Firewall Keycard',
    systemName: 'FW-GATE-22',
    briefing: 'Deduce the two-part credentials protecting the firewall ruleset.',
    storySnippet: 'Each seal cross-references cipher logic.',
    difficulty: 'agent',
    stages: [
      {
        prompt: 'Stage 1 — Shift word',
        clues: ['Shift "FIRE" backward by 1 in Caesar cipher.', 'F->E, I->H, R->Q, E->D.'],
        pattern: 'AAAA',
        answer: 'EHQD',
        hint: 'Subtract 1 from every letter index.',
        explanation: 'Shifting FIRE by -1 gives EHQD.',
      },
      {
        prompt: 'Stage 2 — Numeric port',
        clues: ['Standard HTTPS port number.'],
        pattern: '###',
        answer: '443',
        hint: 'HTTP is 80; encrypted HTTPS uses 443.',
        explanation: 'HTTPS runs on default port 443.',
      },
    ],
  }),
  makeCipherMission({
    num: 23, chapter: 3, title: 'Switchboard Hex',
    briefing: 'Decode the switchboard routing command from hexadecimal.',
    storySnippet: '0x20 denotes a space between two words.',
    answer: 'ZERO TRACE', layers: [{ type: 'hex' }], difficulty: 'agent',
    hints: ['Use the Hex converter in Cipher Tools.', 'First word is ZERO.', 'Second word starts with T.'],
    explanation: 'Converting the hexadecimal pairs to ASCII reveals ZERO TRACE.',
  }),
  makeCipherMission({
    num: 24, chapter: 3, title: 'Substitution Cipher II',
    briefing: 'Decrypt using a substitution key built from keyword "CIPHER".',
    storySnippet: 'A new courier team rotates to a fresh alphabet mapping.',
    answer: 'BEACON', layers: [{ type: 'substitution', key: 'CIPHER', alphabet: SUB_KEY_2 }], difficulty: 'agent',
    hints: [`Key alphabet starts with ${SUB_KEY_2.slice(0, 10)}.`, 'Enter keyword CIPHER in the Substitution tool.', '6-letter word meaning a signal light.'],
    explanation: `Inverting substitution alphabet ${SUB_KEY_2} yields BEACON.`,
  }),
  makeTerminalMission({
    num: 25, chapter: 3, title: 'Substation Dump',
    host: 'sub-25.shadow.sim', user: 'agent',
    briefing: 'Analyze the Morse signal buried in telemetry.dat.',
    storySnippet: 'The station relays timing pulses across three continents.',
    objective: 'Read telemetry.dat, decode the Morse string, and submit the codeword.',
    accessCode: 'CIPHER',
    difficulty: 'agent',
    files: [
      { name: 'telemetry.dat', content: 'MODE=MORSE\nBURST=' + morseEncode('CIPHER') },
      { name: 'ops.txt', content: 'Use "analyze telemetry.dat" or "decode morse <burst>".' },
    ],
    hints: ['Run "cat telemetry.dat".', 'Pass the dots and dashes into "decode morse".', 'Starts with CI.'],
    explanation: `Morse code "${morseEncode('CIPHER')}" decodes to CIPHER.`,
  }),
  makeCipherMission({
    num: 26, chapter: 3, title: 'Layered Opening',
    briefing: 'First dual-layer challenge! Strip Base64 first, then reverse Caesar (+3).',
    storySnippet: 'SHADOW begins stacking two encodings on sensitive dispatches.',
    answer: 'ACCESS', layers: [{ type: 'caesar', shift: 3 }, { type: 'base64' }], difficulty: 'agent',
    hints: ['Step 1: Decode the displayed string from Base64.', 'Step 2: Shift that intermediate text backward by 3.', '6-letter entry permission word.'],
    explanation: 'Decoding Base64 reveals the Caesar (+3) text; shifting backward by 3 recovers ACCESS.',
  }),
  makePasswordMission({
    num: 27, chapter: 3, title: 'Biometric Override',
    systemName: 'BIO-LOCK-27',
    briefing: 'Unlock the secondary vault inside the infiltration hub.',
    storySnippet: 'Only logic unlocks the chamber—no brute force allowed.',
    difficulty: 'agent',
    stages: [
      {
        prompt: 'Stage 1 — Sequence completion',
        clues: ['Prime sequence: 11, 13, 17, 19, ??', 'What is the next prime number?'],
        pattern: '##',
        answer: '23',
        hint: '20, 21, and 22 are composite.',
        explanation: 'The next prime after 19 is 23.',
      },
      {
        prompt: 'Stage 2 — Atbash key',
        clues: ['Apply Atbash to "GATE".'],
        pattern: 'AAAA',
        answer: 'TZGV',
        hint: 'G->T, A->Z, T->G, E->V.',
        explanation: 'Mirroring GATE in the alphabet produces TZGV.',
      },
    ],
  }),
  makeCipherMission({
    num: 28, chapter: 3, title: 'Keyed Dispatch',
    briefing: 'Decrypt this Vigenère transmission encrypted with keyword "LOCK".',
    storySnippet: 'Keyword length is 4—perfect for repeating across an 8-letter word.',
    answer: 'BLACKBOX', layers: [{ type: 'vigenere', key: 'LOCK' }], difficulty: 'agent',
    hints: ['Open Vigenère helper with keyword LOCK.', 'First 5 letters spell BLACK.', 'A flight recorder device.'],
    explanation: 'Decrypting with Vigenère key LOCK reveals BLACKBOX.',
  }),
  makeTerminalMission({
    num: 29, chapter: 3, title: 'Mirror Auth File',
    host: 'auth-29.shadow.sim', user: 'agent',
    briefing: 'An Atbash token hides inside a hidden auth configuration.',
    storySnippet: 'One more terminal breach completes Chapter 3.',
    objective: 'Find .auth, decode Atbash, and submit the token.',
    accessCode: 'MATRIX',
    difficulty: 'agent',
    files: [
      { name: 'status.txt', content: 'Auth mirrors alphabet A<->Z. Check hidden files.' },
      { name: '.auth', hidden: true, content: 'MIRROR_TOKEN=' + encodeLayers('MATRIX', [{ type: 'atbash' }]) },
    ],
    hints: ['Run "ls -a" and "cat .auth".', 'Use "decode atbash <token>".', 'Submit the decoded 6-letter word.'],
    explanation: 'Applying Atbash twice returns the original token MATRIX.',
  }),
  makeCipherMission({
    num: 30, chapter: 3, title: 'Chapter 3 Finale: Black Vault',
    briefing: 'Identify the outer encoding, convert binary to text, and reveal the next target.',
    storySnippet: 'You breached the infiltration tier. Ahead lies the Hidden Network.',
    answer: 'BLACK VAULT', layers: [{ type: 'binary' }], identifyCipher: true, difficulty: 'agent',
    hints: ['Pure 0s and 1s in 8-bit groups mean Binary Code.', 'Use the Binary converter in Cipher Tools.', 'Two words: color + secure container.'],
    explanation: 'Decoding the 11 ASCII binary bytes reveals BLACK VAULT.',
  }),

  // ================= CHAPTER 4: THE HIDDEN NETWORK (31-40) =================
  makeCipherMission({
    num: 31, chapter: 4, title: 'Wrapped Shift',
    briefing: 'Dual-layer cipher: decode Hex first, then shift Caesar backward by 5.',
    storySnippet: 'Messages crossing the inner ring carry nested wrappers.',
    answer: 'SECTOR', layers: [{ type: 'caesar', shift: 5 }, { type: 'hex' }], difficulty: 'phantom',
    hints: ['Step 1: Convert Hex to ASCII.', 'Step 2: Apply Caesar -5 to the ASCII string.', '6-letter zone word.'],
    explanation: 'Hex decoding exposes the Caesar (+5) payload; shifting -5 gives SECTOR.',
  }),
  makeCipherMission({
    num: 32, chapter: 4, title: 'Vigenère Network',
    briefing: 'Decode this two-word location encrypted with Vigenère key "GRID".',
    storySnippet: 'The Hidden Network spans four encrypted relay continents.',
    answer: 'NORTH GRID', layers: [{ type: 'vigenere', key: 'GRID' }], difficulty: 'phantom',
    hints: ['Use the Vigenère helper with keyword GRID.', 'First word is a compass direction.', 'Second word is the same as the key.'],
    explanation: 'Reversing Vigenère key GRID yields NORTH GRID.',
  }),
  makePasswordMission({
    num: 33, chapter: 4, title: 'Relay Ring Safe',
    systemName: 'RING-SAFE-33',
    briefing: 'Three clues isolate the exact password to an internal routing shard.',
    storySnippet: 'Every digit in the PIN narrows down the SHADOW operator schedule.',
    difficulty: 'phantom',
    stages: [
      {
        prompt: 'Stage 1 — 4-digit code',
        clues: [
          'Year standard ASCII was first published: 1963.',
          'Add 111 to it.',
        ],
        pattern: '####',
        answer: '2074',
        hint: '1963 + 111 = 2074.',
        explanation: 'Adding 111 to 1963 yields 2074.',
      },
      {
        prompt: 'Stage 2 — Base64 pass',
        clues: [`Decode Base64 string: "${base64Encode('RING')}"`],
        pattern: 'AAAA',
        answer: 'RING',
        hint: 'Use the Base64 tool or decode mentally.',
        explanation: `Base64 ${base64Encode('RING')} decodes to RING.`,
      },
    ],
  }),
  makeCipherMission({
    num: 34, chapter: 4, title: 'Mirror Base',
    briefing: 'Dual-layer cipher: decode Base64, then reverse Atbash.',
    storySnippet: 'A classic reflection wrapped in transport encoding.',
    answer: 'GLASS EYE', layers: [{ type: 'atbash' }, { type: 'base64' }], difficulty: 'phantom',
    hints: ['Step 1: Decode from Base64.', 'Step 2: Apply Atbash mirror to the result.', 'Two words, surveillance slang.'],
    explanation: 'Peeling Base64 and flipping Atbash recovers GLASS EYE.',
  }),
  makeTerminalMission({
    num: 35, chapter: 4, title: 'Mesh Audit',
    host: 'mesh-35.shadow.sim', user: 'phantom',
    briefing: 'Cross-reference logs to locate the hidden binary payload.',
    storySnippet: 'Multiple decoys fill the directory—grep for KEY.',
    objective: 'Locate the hidden file, decode binary, and submit the access code.',
    accessCode: 'KRONOS',
    difficulty: 'phantom',
    files: [
      { name: 'decoy.log', content: 'NOISE=0000\nNOISE=1111\nNOISE=DEADBEEF' },
      { name: '.mesh_key', hidden: true, content: 'KEY=' + encodeLayers('KRONOS', [{ type: 'binary' }]) },
    ],
    hints: ['Use "ls -a" to find .mesh_key.', 'Use "cat .mesh_key".', 'Pass the binary bytes into "decode binary".'],
    explanation: 'Decoding the 6 ASCII binary bytes in .mesh_key yields KRONOS.',
  }),
  makeCipherMission({
    num: 36, chapter: 4, title: 'Vector Map',
    briefing: 'Monoalphabetic substitution encrypted with keyword "VECTOR".',
    storySnippet: 'Map each substituted letter carefully back to standard A–Z.',
    answer: 'DEEP SIGNAL', layers: [{ type: 'substitution', key: 'VECTOR', alphabet: SUB_KEY_3 }], difficulty: 'phantom',
    hints: [`Key alphabet starts with ${SUB_KEY_3.slice(0, 10)}.`, 'Use keyword VECTOR in Substitution helper.', 'Two words describing a buried transmission.'],
    explanation: `Inverting substitution alphabet ${SUB_KEY_3} recovers DEEP SIGNAL.`,
  }),
  makeCipherMission({
    num: 37, chapter: 4, title: 'Morse Hex Combo',
    briefing: 'Dual-layer: convert Hex to ASCII, then decode the resulting Morse code.',
    storySnippet: 'Signals buried inside packet dumps are SHADOW’s trademark.',
    answer: 'NEXUS', layers: [{ type: 'morse' }, { type: 'hex' }], difficulty: 'phantom',
    hints: ['Step 1: Convert Hex to text (it yields dots and dashes).', 'Step 2: Translate the Morse symbols.', '5-letter hub name.'],
    explanation: 'Hex decodes to Morse, which translates directly to NEXUS.',
  }),
  makePasswordMission({
    num: 38, chapter: 4, title: 'Network Spine Vault',
    systemName: 'SPINE-CORE-38',
    briefing: 'Decrypt the access sequence guarding the network map.',
    storySnippet: 'We are two nodes away from identifying SHADOW’s leader.',
    difficulty: 'phantom',
    stages: [
      {
        prompt: 'Stage 1 — Binary sum',
        clues: ['Convert 00001100 and 00010010 to decimal and add them.'],
        pattern: '##',
        answer: '30',
        hint: '00001100 = 12, 00010010 = 18.',
        explanation: '12 + 18 = 30.',
      },
      {
        prompt: 'Stage 2 — Vigenère word',
        clues: ['Decrypt Vigenère text "' + encodeLayers('APEX', [{ type: 'vigenere', key: 'KEY' }]) + '" with key "KEY".'],
        pattern: 'AAAA',
        answer: 'APEX',
        hint: 'First letter is A, last is X.',
        explanation: 'Reversing Vigenère key KEY produces APEX.',
      },
    ],
  }),
  makeTerminalMission({
    num: 39, chapter: 4, title: 'Master Log Extraction',
    host: 'core-39.shadow.sim', user: 'phantom',
    briefing: 'Inspect the firewall trace to uncover the Base64 routing credential.',
    storySnippet: 'One command isolates the real packet.',
    objective: 'Grep for ROUTE in trace.log, decode Base64, and submit the code.',
    accessCode: 'OMEGA',
    difficulty: 'phantom',
    files: [
      { name: 'trace.log', content: 'PKT 1 OK\nPKT 2 OK\nPKT 3 ROUTE=' + base64Encode('OMEGA') + '\nPKT 4 OK' },
    ],
    hints: ['Run "grep ROUTE trace.log".', 'Run "decode base64 <token>".', '5-letter Greek letter.'],
    explanation: `Base64 ${base64Encode('OMEGA')} decodes to OMEGA.`,
  }),
  makeCipherMission({
    num: 40, chapter: 4, title: 'Chapter 4 Finale: Hidden Archive',
    briefing: 'Decrypt this Vigenère dossier using keyword "ECHO" and identify the file.',
    storySnippet: 'The Hidden Network falls. The final chapter begins: SHADOW PROTOCOL.',
    answer: 'HIDDEN ARCHIVE', layers: [{ type: 'vigenere', key: 'ECHO' }], difficulty: 'phantom',
    hints: ['Use Vigenère tool with key ECHO.', 'Two words, 6 and 7 letters.', 'Starts with HIDDEN.'],
    explanation: 'Decoding with Vigenère key ECHO reveals HIDDEN ARCHIVE.',
  }),

  // ================= CHAPTER 5: SHADOW PROTOCOL (41-50) =================
  makeCipherMission({
    num: 41, chapter: 5, title: 'Protocol Alpha',
    briefing: 'Dual-layer Caesar (+9) wrapped in Base64.',
    storySnippet: 'SHADOW triggered emergency lockouts across all remaining nodes.',
    answer: 'TRACE THE NODE', layers: [{ type: 'caesar', shift: 9 }, { type: 'base64' }], difficulty: 'phantom',
    hints: ['First decode from Base64.', 'Then shift Caesar backward by 9.', '3-word directive.'],
    explanation: 'Base64 decode followed by Caesar -9 yields TRACE THE NODE.',
  }),
  makeCipherMission({
    num: 42, chapter: 5, title: 'Falcon Cipher',
    briefing: 'Monoalphabetic substitution encrypted with keyword "FALCON".',
    storySnippet: 'Our informant transmitted the mastermind’s fallback command.',
    answer: 'SILENT CHANNEL', layers: [{ type: 'substitution', key: 'FALCON', alphabet: SUB_KEY_4 }], difficulty: 'phantom',
    hints: [`Key alphabet begins with ${SUB_KEY_4.slice(0, 10)}.`, 'Enter keyword FALCON in Substitution tool.', 'First word: SILENT.'],
    explanation: `Inverting substitution key ${SUB_KEY_4} recovers SILENT CHANNEL.`,
  }),
  makePasswordMission({
    num: 43, chapter: 5, title: 'Vault Directive I',
    systemName: 'DIRECTIVE-43',
    briefing: 'Break through the first directive vault of Chapter 5.',
    storySnippet: 'Each cipher stage unlocks part of the SHADOW identity file.',
    difficulty: 'phantom',
    stages: [
      {
        prompt: 'Stage 1 — Caesar shift',
        clues: [`Decrypt "${caesarShift('ZERO', 11)}" with Caesar shift -11.`],
        pattern: 'AAAA',
        answer: 'ZERO',
        hint: 'Z shifted +11 is K; reverse K by -11.',
        explanation: 'Shifting backward by 11 yields ZERO.',
      },
      {
        prompt: 'Stage 2 — Hexadecimal count',
        clues: ['Convert hex 0xFF to decimal.'],
        pattern: '###',
        answer: '255',
        hint: '15 × 16 + 15 = 255.',
        explanation: '0xFF is the maximum value of one byte: 255.',
      },
    ],
  }),
  makeCipherMission({
    num: 44, chapter: 5, title: 'Signal Mirror',
    briefing: 'Identify the outer layer, convert Hex, then reverse Atbash.',
    storySnippet: 'We are reading SHADOW’s internal panic traffic.',
    answer: 'BREAK THE VAULT', layers: [{ type: 'atbash' }, { type: 'hex' }], difficulty: 'phantom',
    hints: ['Step 1: Hex to ASCII.', 'Step 2: Apply Atbash mirror.', 'Three words starting with BREAK.'],
    explanation: 'Hex decoding + Atbash yields BREAK THE VAULT.',
  }),
  makeTerminalMission({
    num: 45, chapter: 5, title: 'Ghost Architect Node',
    host: 'architect-45.shadow.sim', user: 'director',
    briefing: 'Inspect hidden forensic logs to expose SHADOW’s alias.',
    storySnippet: 'The mastermind’s terminal signature is finally within reach.',
    objective: 'Reveal hidden files, decode Caesar (-7), and submit the alias.',
    accessCode: 'VANGUARD',
    difficulty: 'phantom',
    files: [
      { name: 'README.txt', content: 'Hidden logs store encrypted alias data.' },
      { name: '.alias', hidden: true, content: 'CAESAR7=' + caesarShift('VANGUARD', 7) },
    ],
    hints: ['Run "ls -a" and "cat .alias".', 'Run "decode caesar <text> 7".', 'Submit the 8-letter alias.'],
    explanation: `${caesarShift('VANGUARD', 7)} shifted backward by 7 reveals VANGUARD.`,
  }),
  makeCipherMission({
    num: 46, chapter: 5, title: 'Vigenère Omega',
    briefing: 'Decrypt the order using Vigenère keyword "BOLT".',
    storySnippet: 'Every relay station must lock down at once.',
    answer: 'FINAL DISPATCH', layers: [{ type: 'vigenere', key: 'BOLT' }], difficulty: 'phantom',
    hints: ['Use Vigenère tool with key BOLT.', 'First word is FINAL.', 'Second word means message sent out.'],
    explanation: 'Vigenère decryption with keyword BOLT produces FINAL DISPATCH.',
  }),
  makeCipherMission({
    num: 47, chapter: 5, title: 'Double Encoded Key',
    briefing: 'Peel Base64, then convert Hex to ASCII.',
    storySnippet: 'Binary-to-text over base-16 encoding.',
    answer: 'VERIFY THE KEY', layers: [{ type: 'hex' }, { type: 'base64' }], difficulty: 'phantom',
    hints: ['First decode Base64.', 'Next convert the Hex bytes to ASCII.', 'Three words starting with VERIFY.'],
    explanation: 'Base64 -> Hex -> ASCII produces VERIFY THE KEY.',
  }),
  makePasswordMission({
    num: 48, chapter: 5, title: 'Core Shutdown Seal',
    systemName: 'SHUTDOWN-48',
    briefing: 'Three final mathematical locks guard the master shutdown key.',
    storySnippet: 'One mistake resets nothing—think carefully and clear every stage.',
    difficulty: 'phantom',
    stages: [
      {
        prompt: 'Stage 1 — Powers of two',
        clues: ['2^8 = ?'],
        pattern: '###',
        answer: '256',
        hint: 'Number of distinct values in an 8-bit byte.',
        explanation: '2 raised to the 8th power is 256.',
      },
      {
        prompt: 'Stage 2 — Atbash seal',
        clues: ['Atbash of "CORE".'],
        pattern: 'AAAA',
        answer: 'XLIV',
        hint: 'C->X, O->L, R->I, E->V.',
        explanation: 'Mirroring CORE gives XLIV.',
      },
      {
        prompt: 'Stage 3 — Hex final',
        clues: [`Decode hex "${hexEncode('END')}"`],
        pattern: 'AAA',
        answer: 'END',
        hint: '45=E, 4E=N, 44=D.',
        explanation: `Hex ${hexEncode('END')} decodes to END.`,
      },
    ],
  }),
  makeTerminalMission({
    num: 49, chapter: 5, title: 'Last Bastion Terminal',
    host: 'bastion-49.shadow.sim', user: 'director',
    briefing: 'Extract the final launch key from the hidden beacon file.',
    storySnippet: 'One step left before Mission 50: SHADOW PROTOCOL.',
    objective: 'Find the hidden file, decode Base64, and submit the launch key.',
    accessCode: 'ECLIPSE',
    difficulty: 'phantom',
    files: [
      { name: 'status.log', content: 'Lockdown imminent. Verify hidden beacon.' },
      { name: '.beacon', hidden: true, content: 'LAUNCH_B64=' + base64Encode('ECLIPSE') },
    ],
    hints: ['Run "ls -a".', 'Run "cat .beacon".', 'Decode the Base64 token using "decode base64".'],
    explanation: `Base64 ${base64Encode('ECLIPSE')} decodes to ECLIPSE.`,
  }),
  makeCipherMission({
    num: 50, chapter: 5, title: 'SHADOW PROTOCOL',
    briefing: 'Final Mission! Strip Base64, then reverse Vigenère using keyword "SHADOW" to unmask the final protocol.',
    storySnippet: 'The mastermind’s last layer stands between you and complete neutralization of SHADOW.',
    answer: 'SHADOW PROTOCOL', layers: [{ type: 'vigenere', key: 'SHADOW' }, { type: 'base64' }], difficulty: 'phantom',
    hints: ['Step 1: Decode the displayed string from Base64.', 'Step 2: Decrypt that intermediate text with Vigenère key SHADOW.', 'The title of this very operation.'],
    explanation: 'Decoding Base64 exposes the Vigenère ciphertext. Decrypting with keyword SHADOW unveils SHADOW PROTOCOL and closes the case!',
  }),
];

export function getMissionByNumber(num: number): AnyMission | undefined {
  return CAMPAIGN_MISSIONS.find((m) => m.missionNumber === num);
}

export function getMissionById(id: string): AnyMission | undefined {
  return CAMPAIGN_MISSIONS.find((m) => m.id === id);
}

export function getMissionsByChapter(chapter: number): AnyMission[] {
  return CAMPAIGN_MISSIONS.filter((m) => m.chapter === chapter);
}

export function getCipherTypeDistribution(): Record<CipherType, number> {
  const counts: Record<CipherType, number> = {
    caesar: 0, atbash: 0, vigenere: 0, substitution: 0,
    morse: 0, binary: 0, hex: 0, base64: 0,
  };
  for (const m of CAMPAIGN_MISSIONS) {
    if (m.kind === 'cipher') {
      counts[m.primaryType]++;
    }
  }
  return counts;
}
