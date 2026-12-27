import test from 'node:test';
import assert from 'node:assert/strict';
import {
  atbash,
  base64Decode,
  base64Encode,
  binaryDecode,
  binaryEncode,
  buildSubstitutionAlphabet,
  caesarShift,
  checkCipherAnswer,
  decodeLayers,
  encodeLayers,
  hexDecode,
  hexEncode,
  morseDecode,
  morseEncode,
  substitutionDecode,
  substitutionEncode,
  vigenereDecode,
  vigenereEncode,
} from './ciphers';
import { CAMPAIGN_MISSIONS, CHAPTERS, getMissionsByChapter } from './campaign';
import { STANDALONE_PASSWORD_PUZZLES, generateCipherPuzzle, generateDailyChallenge } from './puzzles';
import { STANDALONE_TERMINAL_MISSIONS, executeTerminalCommand } from './terminalData';
import {
  calculateComboMultiplier,
  calculateMissionRewards,
  calculateStarRating,
  checkAndAwardAchievements,
  createDefaultSave,
  getLevelFromXp,
} from './progression';
import type { CipherType } from './types';

test('all 8 ciphers round-trip mathematically accurately', () => {
  const sample = 'SHADOW PROTOCOL 2026';
  const alphaOnly = 'SHADOW PROTOCOL';

  assert.equal(caesarShift(caesarShift(sample, 7), -7), sample);
  assert.equal(caesarShift('SHADOW', 3), 'VKDGRZ');
  assert.equal(caesarShift('HELLO', 13), 'URYYB');
  assert.equal(caesarShift('URYYB', 13), 'HELLO');

  assert.equal(atbash(atbash(alphaOnly)), alphaOnly);
  assert.equal(atbash('SHADOW'), 'HSZWLD');

  assert.equal(vigenereDecode(vigenereEncode(alphaOnly, 'KEY'), 'KEY'), alphaOnly);
  assert.equal(vigenereDecode(vigenereEncode(alphaOnly, 'SHADOW'), 'SHADOW'), alphaOnly);

  const subKey = buildSubstitutionAlphabet('CRYPTO');
  assert.equal(subKey.length, 26);
  assert.equal(new Set(subKey).size, 26);
  assert.equal(substitutionDecode(substitutionEncode(alphaOnly, subKey), subKey), alphaOnly);

  assert.equal(morseDecode(morseEncode(sample)), sample);
  assert.equal(morseEncode('SOS'), '... --- ...');

  assert.equal(binaryDecode(binaryEncode(sample)), sample);
  assert.equal(binaryEncode('A'), '01000001');

  assert.equal(hexDecode(hexEncode(sample)), sample);
  assert.equal(hexEncode('A'), '41');

  assert.equal(base64Decode(base64Encode(sample)), sample);
  assert.equal(base64Encode('NODE'), 'Tk9ERQ==');
});

test('multi-layer encode/decode round-trip and validation', () => {
  const layers = [
    { type: 'vigenere' as const, key: 'SHADOW' },
    { type: 'base64' as const },
  ];
  const ct = encodeLayers('SHADOW PROTOCOL', layers);
  assert.notEqual(ct, 'SHADOW PROTOCOL');
  assert.equal(decodeLayers(ct, layers), 'SHADOW PROTOCOL');

  assert.equal(checkCipherAnswer(' shadow  protocol ', 'SHADOW PROTOCOL', true, 'vigenere', 'vigenere').ok, true);
  assert.equal(checkCipherAnswer('SHADOW PROTOCOL', 'SHADOW PROTOCOL', true, 'caesar', 'vigenere').ok, false);
});

test('campaign has exactly 50 progressive missions across 5 chapters and every mission is solvable', () => {
  assert.equal(CHAPTERS.length, 5);
  assert.equal(CAMPAIGN_MISSIONS.length, 50);

  for (let ch = 1; ch <= 5; ch++) {
    assert.equal(getMissionsByChapter(ch).length, 10, `Chapter ${ch} should have 10 missions`);
  }

  for (const mission of CAMPAIGN_MISSIONS) {
    if (mission.kind === 'cipher') {
      const decoded = decodeLayers(mission.ciphertext, mission.layers);
      assert.equal(decoded, mission.answer, `Mission ${mission.missionNumber} (${mission.title}) failed decode`);
    } else if (mission.kind === 'password') {
      assert.ok(mission.stages.length >= 1);
      for (const st of mission.stages) {
        assert.ok(st.answer.length >= 2);
      }
    } else if (mission.kind === 'terminal') {
      const res = executeTerminalCommand(`submit ${mission.accessCode}`, mission);
      assert.equal(res.solved, true, `Terminal mission ${mission.missionNumber} failed submit check`);
    }
  }
});

test('standalone password puzzles and terminal missions are solvable', () => {
  assert.ok(STANDALONE_PASSWORD_PUZZLES.length >= 4);
  for (const vault of STANDALONE_PASSWORD_PUZZLES) {
    assert.ok(vault.stages.length >= 2);
  }

  assert.ok(STANDALONE_TERMINAL_MISSIONS.length >= 4);
  for (const term of STANDALONE_TERMINAL_MISSIONS) {
    const lsRes = executeTerminalCommand('ls -a', term);
    assert.ok(lsRes.output.length > 0);
    const submitRes = executeTerminalCommand(`submit ${term.accessCode}`, term);
    assert.equal(submitRes.solved, true);
    const wrongRes = executeTerminalCommand('submit WRONG99', term);
    assert.equal(Boolean(wrongRes.solved), false);
  }

  // Test grep + decode commands inside terminal simulation
  const ghost = STANDALONE_TERMINAL_MISSIONS[0];
  const grepRes = executeTerminalCommand('grep payload_b64 access.log', ghost);
  assert.ok(grepRes.output.some((line) => line.includes('payload_b64=')));
  const b64Res = executeTerminalCommand(`decode base64 ${base64Encode('ECHO47')}`, ghost);
  assert.ok(b64Res.output[0].includes('ECHO47'));
});

test('daily challenge is deterministic for a given date', () => {
  const a = generateDailyChallenge('2026-12-26');
  const b = generateDailyChallenge('2026-12-26');
  assert.equal(a.ciphertext, b.ciphertext);
  assert.equal(a.answer, b.answer);
  assert.equal(decodeLayers(a.ciphertext, a.layers), a.answer);
});

test('random cipher generator produces solvable puzzles for every cipher type', () => {
  const types: CipherType[] = ['caesar', 'atbash', 'vigenere', 'substitution', 'morse', 'binary', 'hex', 'base64'];
  for (const t of types) {
    const p = generateCipherPuzzle({ type: t, difficulty: 'agent', identifyCipher: true, seed: 12345 });
    assert.equal(decodeLayers(p.ciphertext, p.layers), p.answer);
  }
});

test('progression math: levels, stars, combos, rewards, achievements', () => {
  assert.equal(calculateStarRating(0, 0), 3);
  assert.equal(calculateStarRating(1, 1), 2);
  assert.equal(calculateStarRating(2, 0), 1);

  assert.equal(calculateComboMultiplier(0), 1);
  assert.equal(calculateComboMultiplier(2), 2);
  assert.equal(calculateComboMultiplier(5), 3);
  assert.equal(calculateComboMultiplier(8), 4);

  const lvl1 = getLevelFromXp(0);
  assert.equal(lvl1.level, 1);
  const lvlUp = getLevelFromXp(600);
  assert.ok(lvlUp.level >= 2);

  const rewardFresh = calculateMissionRewards(100, 50, 3, 'agent', false);
  const rewardReplay = calculateMissionRewards(100, 50, 3, 'agent', true);
  assert.ok(rewardFresh.xp > rewardReplay.xp);

  const save = createDefaultSave();
  save.stats.totalSolved = 1;
  save.stats.perfectMissions = 1;
  const newly = checkAndAwardAchievements(save);
  assert.ok(newly.some((a) => a.id === 'first_decode'));
  assert.ok(newly.some((a) => a.id === 'perfect_solve'));
});
