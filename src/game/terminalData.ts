import { base64Encode, caesarShift, hexEncode, morseEncode } from './ciphers';
import type { TerminalMission } from './types';

export const STANDALONE_TERMINAL_MISSIONS: TerminalMission[] = [
  {
    id: 'term-ghost-relay',
    title: 'Ghost Relay Trace',
    host: 'relay-04.aegis.sim',
    user: 'analyst',
    kind: 'terminal',
    difficulty: 'analyst',
    xpReward: 180,
    coinReward: 90,
    briefing: 'An unauthorized beacon pinged Sector 4. Inspect the simulated system files and decode the hidden access code.',
    objective: 'Find and submit the 6-character override token concealed inside the relay logs.',
    accessCode: 'ECHO47',
    files: [
      {
        name: 'README.txt',
        content:
          'AEGIS RELAY NODE 04 — INCIDENT SNAPSHOT\n' +
          'Start with: ls, cat <file>, grep <term>, decode base64 <text>.\n' +
          'Check access.log and beacon.note for anomalies.',
      },
      {
        name: 'access.log',
        content:
          '02:11:04 OK    user=svc-sync    action=heartbeat\n' +
          '02:11:42 OK    user=m.chen      action=read-config\n' +
          '02:12:09 WARN  user=shadow-op   action=payload_b64=' + base64Encode('ECHO47') + '\n' +
          '02:12:18 OK    user=svc-sync    action=rotate-key\n',
      },
      {
        name: 'beacon.note',
        content:
          'Night Watch Memo:\n' +
          'The intruder left a Base64 string tagged payload_b64 in access.log.\n' +
          'Use: decode base64 <string> to reveal the override token.',
      },
    ],
    hints: [
      'Run "ls" then "cat access.log" to find the WARN line from shadow-op.',
      'Copy the Base64 token after payload_b64= and pass it to "decode base64 <token>".',
      'Decoded token starts with E and ends with 47.',
    ],
    explanation: `access.log contained the Base64 string ${base64Encode('ECHO47')}. Decoding it from Base64 yields ECHO47.`,
  },
  {
    id: 'term-subzero-vault',
    title: 'Subzero Server Forensics',
    host: 'archive-09.shadow.sim',
    user: 'guest',
    kind: 'terminal',
    difficulty: 'agent',
    xpReward: 240,
    coinReward: 120,
    briefing: 'A mirrored archive server contains hidden dot-files and hexadecimal fragments. Locate the true clearance phrase.',
    objective: 'Reveal hidden files, decode the hex entry, and submit the clearance phrase.',
    accessCode: 'KRONOS',
    files: [
      {
        name: 'motd.txt',
        content:
          'ARCHIVE NODE 09\n' +
          'Standard directory listings omit hidden entries.\n' +
          'Try "ls -a" to inspect hidden files.',
      },
      {
        name: '.vault_hint',
        hidden: true,
        content:
          'Hex payload cached from key rotation:\n' +
          'HEX=' + hexEncode('KRONOS') + '\n' +
          'Decode using: decode hex <bytes>',
      },
      {
        name: 'auth.log',
        content:
          '09:04:01 DENY  token=DEADBEEF\n' +
          '09:04:55 INFO  hidden_entry=.vault_hint\n' +
          '09:05:12 OK    rotation=complete\n',
      },
    ],
    hints: [
      'Use "ls -a" to display hidden files starting with a dot.',
      'Read ".vault_hint" with "cat .vault_hint".',
      'Run "decode hex" followed by the hex bytes from .vault_hint.',
    ],
    explanation: `Listing hidden files revealed .vault_hint containing ${hexEncode('KRONOS')}, which decodes from hexadecimal to KRONOS.`,
  },
  {
    id: 'term-prism-corridor',
    title: 'Prism Corridor Logs',
    host: 'proxy-12.shadow.sim',
    user: 'operator',
    kind: 'terminal',
    difficulty: 'agent',
    xpReward: 260,
    coinReward: 135,
    briefing: 'Traffic through Proxy 12 was scrubbed, leaving only a shifted cipher key hidden inside a long firewall dump.',
    objective: 'Use grep to isolate the SHADOW tag, decode the Caesar string, and submit the key.',
    accessCode: 'VECTOR',
    files: [
      {
        name: 'brief.txt',
        content:
          'Search firewall.log using "grep SHADOW" to isolate the encrypted entry.\n' +
          'shift_hint=5 is confirmed on this proxy.',
      },
      {
        name: 'firewall.log',
        content:
          'PACKET 1001 ALLOW 10.0.1.4 -> 10.0.1.9\n' +
          'PACKET 1002 ALLOW 10.0.1.8 -> 10.0.2.1\n' +
          'PACKET 1003 DROP  10.0.9.9 -> 10.0.0.1\n' +
          'PACKET 1004 SHADOW CIPHER=' + caesarShift('VECTOR', 5) + ' SHIFT=5\n' +
          'PACKET 1005 ALLOW 10.0.2.3 -> 10.0.2.7\n' +
          'PACKET 1006 ALLOW 10.0.3.1 -> 10.0.1.2\n',
      },
    ],
    hints: [
      'Run "grep SHADOW firewall.log" to quickly locate the dropped line.',
      'Use "decode caesar <cipher> 5" to reverse the +5 shift.',
      'The plaintext word is a 6-letter navigation term.',
    ],
    explanation: `${caesarShift('VECTOR', 5)} shifted backward by 5 positions decrypts to VECTOR.`,
  },
  {
    id: 'term-omega-dispatch',
    title: 'Omega Signal Capture',
    host: 'sat-link-02.aegis.sim',
    user: 'signal',
    kind: 'terminal',
    difficulty: 'phantom',
    xpReward: 320,
    coinReward: 165,
    briefing: 'A radio intercept captured Morse pulses disguised as packet timing telemetry. Reconstruct the callsign.',
    objective: 'Inspect radio.dat, decode the Morse sequence, and submit the callsign.',
    accessCode: 'MIRAGE',
    files: [
      {
        name: 'radio.dat',
        content:
          'SAT-LINK 02 CAPTURE\n' +
          'MODULATION: MORSE\n' +
          'SIGNAL: ' + morseEncode('MIRAGE') + '\n',
      },
      {
        name: 'help.note',
        content: 'Use: decode morse "<dots and dashes>" to translate.',
      },
    ],
    hints: [
      'Read radio.dat using "cat radio.dat".',
      'Pass the entire Morse sequence to "decode morse <sequence>".',
      'M is --, I is .., R is .-.',
    ],
    explanation: `The Morse transmission "${morseEncode('MIRAGE')}" translates directly to MIRAGE.`,
  },
];

export interface TerminalExecutionResult {
  output: string[];
  solved?: boolean;
  tone?: 'normal' | 'accent' | 'success' | 'error';
  clear?: boolean;
}

export function executeTerminalCommand(
  rawInput: string,
  mission: TerminalMission,
): TerminalExecutionResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return { output: [] };

  const tokens = trimmed.split(/\s+/);
  const cmd = tokens[0].toLowerCase();
  const rest = trimmed.slice(tokens[0].length).trim();

  if (cmd === 'help' || cmd === '?') {
    return {
      tone: 'accent',
      output: [
        'Simulated Aegis Shell — Available Commands:',
        '  ls [-a]                  List files (-a includes hidden files)',
        '  cat <filename>           Display contents of a file',
        '  grep <term> [file]       Search lines across files',
        '  decode base64 <text>     Decode a Base64 string',
        '  decode hex <bytes>       Decode space-separated hex bytes',
        '  decode caesar <txt> <n>  Shift Caesar ciphertext back by n',
        '  decode morse <code...>   Translate International Morse code',
        '  decode binary <bits...>  Decode 8-bit ASCII binary bytes',
        '  decode atbash <text>     Apply Atbash mirror cipher',
        '  analyze <filename>       Inspect file size and detected encodings',
        '  submit <code>            Submit the discovered access code',
        '  whoami / pwd / clear     Session utilities',
      ],
    };
  }

  if (cmd === 'clear') {
    return { output: [], clear: true };
  }

  if (cmd === 'whoami') {
    return { output: [`${mission.user}@${mission.host}`] };
  }

  if (cmd === 'pwd') {
    return { output: [`/missions/${mission.id}`] };
  }

  if (cmd === 'ls' || cmd === 'dir') {
    const showAll = tokens.includes('-a') || tokens.includes('-la') || tokens.includes('-al');
    const visible = mission.files.filter((f) => showAll || !f.hidden);
    if (visible.length === 0) return { output: ['(empty directory)'] };
    return {
      output: visible.map((f) =>
        `${f.hidden ? '-rw------- (hidden)' : '-rw-r--r--         '}  ${String(f.content.length).padStart(4, ' ')}B  ${f.name}`,
      ),
    };
  }

  if (cmd === 'cat' || cmd === 'type') {
    if (!rest) return { output: ['Usage: cat <filename>'], tone: 'error' };
    const file = mission.files.find((f) => f.name.toLowerCase() === rest.toLowerCase());
    if (!file) return { output: [`cat: ${rest}: No such file in current directory`], tone: 'error' };
    return { output: file.content.split('\n') };
  }

  if (cmd === 'grep') {
    if (!rest) return { output: ['Usage: grep <term> [filename]'], tone: 'error' };
    const term = tokens[1];
    const targetFile = tokens[2];
    const pool = targetFile
      ? mission.files.filter((f) => f.name.toLowerCase() === targetFile.toLowerCase())
      : mission.files;
    if (pool.length === 0) return { output: [`grep: ${targetFile}: File not found`], tone: 'error' };
    const matches: string[] = [];
    for (const file of pool) {
      for (const line of file.content.split('\n')) {
        if (line.toLowerCase().includes(term.toLowerCase())) {
          matches.push(`${file.name}: ${line}`);
        }
      }
    }
    return matches.length > 0
      ? { output: matches, tone: 'accent' }
      : { output: [`No matches for "${term}".`] };
  }

  if (cmd === 'analyze') {
    if (!rest) return { output: ['Usage: analyze <filename>'], tone: 'error' };
    const file = mission.files.find((f) => f.name.toLowerCase() === rest.toLowerCase());
    if (!file) return { output: [`analyze: ${rest}: File not found`], tone: 'error' };
    const notes: string[] = [`File: ${file.name} (${file.content.length} bytes)`];
    if (/[01]{8}/.test(file.content)) notes.push('Detected pattern: 8-bit binary sequence');
    if (/(\.|-)(\.|-)*\s/.test(file.content) && file.content.includes('/')) {
      notes.push('Detected pattern: Morse code delimiter "/"');
    }
    if (/([0-9A-F]{2}\s+){3,}[0-9A-F]{2}/i.test(file.content)) {
      notes.push('Detected pattern: Hexadecimal byte stream');
    }
    if (/[A-Za-z0-9+/]{8,}={0,2}/.test(file.content) && /base64|b64|=/i.test(file.content)) {
      notes.push('Detected pattern: Possible Base64 payload');
    }
    if (/shift/i.test(file.content)) notes.push('Detected hint: Caesar shift reference');
    if (/atbash|mirror/i.test(file.content)) notes.push('Detected hint: Atbash mirror reference');
    if (notes.length === 1) notes.push('No automated encoding signatures flagged.');
    return { output: notes, tone: 'accent' };
  }

  if (cmd === 'decode') {
    const mode = (tokens[1] ?? '').toLowerCase();
    const argRest = tokens.slice(2).join(' ').replace(/^["']|["']$/g, '');
    if (!mode || !argRest) {
      return {
        output: ['Usage: decode <base64|hex|caesar|morse|binary|atbash> <payload> [shift]'],
        tone: 'error',
      };
    }

    try {
      if (mode === 'base64') {
        const clean = argRest.replace(/[^A-Za-z0-9+/=]/g, '');
        if (clean.length % 4 !== 0 || clean.length === 0) {
          return { output: ['Invalid Base64 length (must be a multiple of 4).'], tone: 'error' };
        }
        const bytes = decodeBase64Inline(clean);
        return { output: [`Decoded (Base64): ${bytes}`], tone: 'accent' };
      }
      if (mode === 'hex') {
        const compact = argRest.replace(/[^0-9a-fA-F]/g, '');
        if (compact.length < 2 || compact.length % 2 !== 0) {
          return { output: ['Invalid hex string (even number of hex digits required).'], tone: 'error' };
        }
        const arr = new Uint8Array(compact.length / 2);
        for (let i = 0; i < compact.length; i += 2) {
          arr[i / 2] = parseInt(compact.slice(i, i + 2), 16);
        }
        return { output: [`Decoded (Hex): ${new TextDecoder().decode(arr)}`], tone: 'accent' };
      }
      if (mode === 'caesar') {
        const parts = tokens.slice(2);
        const shiftNum = Number(parts[parts.length - 1]);
        if (parts.length < 2 || Number.isNaN(shiftNum)) {
          return { output: ['Usage: decode caesar <text> <shift>'], tone: 'error' };
        }
        const payload = parts.slice(0, -1).join(' ').replace(/^["']|["']$/g, '');
        return { output: [`Decoded (Caesar -${shiftNum}): ${caesarShift(payload, -shiftNum)}`], tone: 'accent' };
      }
      if (mode === 'morse') {
        const map: Record<string, string> = {
          '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E', '..-.': 'F',
          '--.': 'G', '....': 'H', '..': 'I', '.---': 'J', '-.-': 'K', '.-..': 'L',
          '--': 'M', '-.': 'N', '---': 'O', '.--.': 'P', '--.-': 'Q', '.-.': 'R',
          '...': 'S', '-': 'T', '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X',
          '-.--': 'Y', '--..': 'Z', '-----': '0', '.----': '1', '..---': '2',
          '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7',
          '---..': '8', '----.': '9',
        };
        const out = argRest
          .split(/\s*\/\s*/)
          .map((w) => w.trim().split(/\s+/).map((s) => map[s] ?? '?').join(''))
          .join(' ');
        return { output: [`Decoded (Morse): ${out}`], tone: 'accent' };
      }
      if (mode === 'binary') {
        const parts = argRest.split(/[\s,]+/).filter((p) => /^[01]{1,8}$/.test(p));
        if (parts.length === 0) return { output: ['No valid binary bytes found.'], tone: 'error' };
        const text = new TextDecoder().decode(new Uint8Array(parts.map((b) => parseInt(b, 2))));
        return { output: [`Decoded (Binary): ${text}`], tone: 'accent' };
      }
      if (mode === 'atbash') {
        const flipped = argRest
          .split('')
          .map((ch) => {
            const c = ch.charCodeAt(0);
            if (c >= 65 && c <= 90) return String.fromCharCode(90 - (c - 65));
            if (c >= 97 && c <= 122) return String.fromCharCode(122 - (c - 97));
            return ch;
          })
          .join('');
        return { output: [`Decoded (Atbash): ${flipped}`], tone: 'accent' };
      }
    } catch {
      return { output: ['Decode failed: malformed input payload.'], tone: 'error' };
    }
    return { output: [`Unknown decode mode "${mode}".`], tone: 'error' };
  }

  if (cmd === 'submit' || cmd === 'unlock' || cmd === 'verify') {
    if (!rest) return { output: ['Usage: submit <access_code>'], tone: 'error' };
    const clean = rest.replace(/^["']|["']$/g, '').trim().toUpperCase();
    if (clean === mission.accessCode.toUpperCase()) {
      return {
        tone: 'success',
        solved: true,
        output: [
          `ACCESS GRANTED — Token "${clean}" verified.`,
          'Node breach complete. Extracting intelligence...',
        ],
      };
    }
    return {
      tone: 'error',
      output: [`ACCESS DENIED — "${clean}" is not the valid access code.`],
    };
  }

  return {
    tone: 'error',
    output: [`Command not recognized: "${cmd}". Type "help" for available commands.`],
  };
}

function decodeBase64Inline(clean: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = chars.indexOf(clean[i]);
    const c1 = chars.indexOf(clean[i + 1]);
    const c2 = clean[i + 2] === '=' ? -1 : chars.indexOf(clean[i + 2]);
    const c3 = clean[i + 3] === '=' ? -1 : chars.indexOf(clean[i + 3]);
    if (c0 < 0 || c1 < 0) throw new Error('bad b64');
    bytes.push((c0 << 2) | (c1 >> 4));
    if (c2 >= 0) bytes.push(((c1 & 0x0f) << 4) | (c2 >> 2));
    if (c3 >= 0) bytes.push(((c2 & 0x03) << 6) | c3);
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}
