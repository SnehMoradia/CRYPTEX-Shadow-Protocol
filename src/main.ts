import './style.css';
import { sound } from './game/audio';
import { CAMPAIGN_MISSIONS, getMissionByNumber } from './game/campaign';
import { CryptexCanvasBg } from './game/canvasBg';
import { checkCipherAnswer, normalizeAnswer } from './game/ciphers';
import {
  addLeaderboardEntry,
  buyHintPack,
  calculateComboMultiplier,
  calculateMissionRewards,
  calculateStarRating,
  checkAndAwardAchievements,
  createDefaultSave,
  getLevelFromXp,
  getTodayKey,
  loadSave,
  persistSave,
  recordMissionCompletion,
} from './game/progression';
import {
  STANDALONE_PASSWORD_PUZZLES,
  generateCipherPuzzle,
  generateDailyChallenge,
} from './game/puzzles';
import { STANDALONE_TERMINAL_MISSIONS, executeTerminalCommand } from './game/terminalData';
import type {
  AnyMission,
  CipherPuzzle,
  CipherType,
  CompletionSnapshot,
  Difficulty,
  ScreenId,
  TerminalMission,
} from './game/types';
import { computeHelperPreview } from './game/ui/cipherHelper';
import {
  renderConfirmResetModal,
  renderCompletionModal,
  renderPauseModal,
  renderTimeAttackResultModal,
} from './game/ui/modal';
import {
  type UIState,
  renderAchievements,
  renderCampaignScreen,
  renderCipherScreen,
  renderDashboard,
  renderMainMenu,
  renderPasswordScreen,
  renderSettings,
  renderStartupScreen,
  renderStats,
  renderTerminalScreen,
  renderTimeAttackScreen,
  renderTopBar,
} from './game/ui/screens';
import { applyVirtualKey } from './game/ui/virtualKeyboard';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app root element');

// Persistent animated canvas sibling outside re-rendered UI
const bgCanvas = document.createElement('canvas');
bgCanvas.className = 'bg-canvas';
bgCanvas.setAttribute('aria-hidden', 'true');
bgCanvas.dataset.testid = 'bg-canvas';
document.body.prepend(bgCanvas);

const shell = document.createElement('div');
shell.className = 'game-shell';
root.appendChild(shell);

const modalHost = document.createElement('div');
root.appendChild(modalHost);

const canvasBg = new CryptexCanvasBg(bgCanvas);

const save = loadSave();
sound.setConfig(save.settings.soundEnabled, save.settings.volume);
const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
canvasBg.setPreferences(save.settings.digitalRain, save.settings.reducedMotion || prefersReduced);
canvasBg.start();

function shouldShowVirtualKeyboard(): boolean {
  if (save.settings.showVirtualKeyboard === 'always') return true;
  if (save.settings.showVirtualKeyboard === 'off') return false;
  return window.innerWidth <= 720;
}

const state: UIState = {
  screen: 'startup',
  save,
  selectedChapter: Math.min(5, Math.max(1, Math.ceil(save.unlockedMission / 10))),
  cipherFilter: 'random',
  activeCipher: null,
  activePassword: null,
  activeTerminal: null,
  passwordStageIdx: 0,
  selectedCipherGuess: null,
  hintsRevealed: 0,
  helperOpen: false,
  helperState: {
    activeTool: 'caesar',
    sampleInput: '',
    shift: 3,
    vigenereKey: 'KEY',
    subKeyword: 'SHADOW',
  },
  feedback: null,
  terminalLines: [],
  showVirtualKeyboard: shouldShowVirtualKeyboard(),
  isDailyRun: false,
  isTimeAttackActive: false,
  taTimeLeft: 60,
  taScore: 0,
  taSolved: 0,
  taCombo: 0,
  taMaxCombo: 0,
  taPuzzle: null,
  taFeedback: null,
  taHintVisible: false,
};

let missionStartMs = Date.now();
let mistakesCount = 0;
let hintsUsedCount = 0;
let paused = false;
let activeModal: 'none' | 'pause' | 'completion' | 'ta-result' | 'reset' = 'none';
let lastCompletion: CompletionSnapshot | null = null;
let lastTaResult: {
  score: number;
  solved: number;
  maxCombo: number;
  coinsEarned: number;
  xpEarned: number;
  isNewBest: boolean;
} | null = null;
let taIntervalId: number | null = null;
let playTimeIntervalId: number | null = null;

function syncBodyState(): void {
  if (activeModal === 'pause') {
    document.body.dataset.state = 'paused';
  } else if (activeModal === 'completion' || activeModal === 'ta-result') {
    document.body.dataset.state = 'gameover';
  } else if (state.screen === 'startup') {
    document.body.dataset.state = 'title';
  } else {
    document.body.dataset.state = 'playing';
  }
}

function render(): void {
  state.showVirtualKeyboard = shouldShowVirtualKeyboard();
  syncBodyState();

  if (state.screen === 'startup') {
    shell.innerHTML = renderStartupScreen(state);
  } else {
    let bodyHtml = '';
    switch (state.screen) {
      case 'menu': bodyHtml = renderMainMenu(state); break;
      case 'dashboard': bodyHtml = renderDashboard(state); break;
      case 'campaign': bodyHtml = renderCampaignScreen(state); break;
      case 'cipher': bodyHtml = renderCipherScreen(state); break;
      case 'password': bodyHtml = renderPasswordScreen(state); break;
      case 'terminal': bodyHtml = renderTerminalScreen(state); break;
      case 'timeattack': bodyHtml = renderTimeAttackScreen(state); break;
      case 'achievements': bodyHtml = renderAchievements(state); break;
      case 'stats': bodyHtml = renderStats(state); break;
      case 'settings': bodyHtml = renderSettings(state); break;
    }
    shell.innerHTML = `${renderTopBar(state)}${bodyHtml}`;
  }

  renderModal();

  if (state.screen === 'terminal') {
    const out = document.getElementById('terminal-output');
    if (out) out.scrollTop = out.scrollHeight;
  }
}

function renderModal(): void {
  if (activeModal === 'pause') {
    modalHost.innerHTML = renderPauseModal();
  } else if (activeModal === 'completion' && lastCompletion) {
    modalHost.innerHTML = renderCompletionModal(lastCompletion);
  } else if (activeModal === 'ta-result' && lastTaResult) {
    modalHost.innerHTML = renderTimeAttackResultModal({
      ...lastTaResult,
      difficulty: state.save.settings.difficulty,
      leaderboard: state.save.leaderboard,
    });
  } else if (activeModal === 'reset') {
    modalHost.innerHTML = renderConfirmResetModal();
  } else {
    modalHost.innerHTML = '';
  }
}

function navigate(screen: ScreenId): void {
  if (screen !== 'timeattack') stopTimeAttackLoop();
  paused = false;
  activeModal = 'none';
  state.screen = screen;
  state.feedback = null;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

function openCipherPuzzle(puzzle: CipherPuzzle, isDaily = false): void {
  stopTimeAttackLoop();
  state.activeCipher = puzzle;
  state.isDailyRun = isDaily;
  state.selectedCipherGuess = null;
  state.hintsRevealed = 0;
  state.feedback = null;
  state.helperOpen = false;
  state.helperState.activeTool = 'caesar';
  state.helperState.sampleInput = '';
  state.helperState.shift = 1;
  state.helperState.vigenereKey = '';
  state.helperState.subKeyword = '';
  missionStartMs = Date.now();
  mistakesCount = 0;
  hintsUsedCount = 0;
  paused = false;
  activeModal = 'none';
  state.screen = 'cipher';
  render();
  document.getElementById('cipher-answer-input')?.focus();
}

function openPasswordVault(vault: typeof STANDALONE_PASSWORD_PUZZLES[number]): void {
  stopTimeAttackLoop();
  state.activePassword = vault;
  state.passwordStageIdx = 0;
  state.hintsRevealed = 0;
  state.feedback = null;
  missionStartMs = Date.now();
  mistakesCount = 0;
  hintsUsedCount = 0;
  paused = false;
  activeModal = 'none';
  state.screen = 'password';
  render();
  document.getElementById('password-answer-input')?.focus();
}

function openTerminalMission(mission: TerminalMission): void {
  stopTimeAttackLoop();
  state.activeTerminal = mission;
  state.hintsRevealed = 0;
  state.feedback = null;
  state.terminalLines = [
    { text: `Connected to simulated node ${mission.host}`, tone: 'accent' },
    { text: `MISSION BRIEF: ${mission.briefing}`, tone: 'normal' },
    { text: `OBJECTIVE: ${mission.objective}`, tone: 'normal' },
    { text: 'Type "help" to list commands. Start with "ls -a".', tone: 'accent' },
  ];
  missionStartMs = Date.now();
  mistakesCount = 0;
  hintsUsedCount = 0;
  paused = false;
  activeModal = 'none';
  state.screen = 'terminal';
  render();
  document.getElementById('terminal-input')?.focus();
}

function launchMission(mission: AnyMission): void {
  if (mission.kind === 'cipher') openCipherPuzzle(mission, false);
  else if (mission.kind === 'password') openPasswordVault(mission);
  else openTerminalMission(mission);
}

function startCampaignNext(): void {
  sound.unlock();
  sound.click();
  const next = getMissionByNumber(state.save.unlockedMission) ?? CAMPAIGN_MISSIONS[0];
  state.selectedChapter = next.chapter ?? 1;
  navigate('campaign');
}

function finishActiveMission(args: {
  id: string;
  title: string;
  modeLabel: string;
  missionNumber?: number;
  baseXp: number;
  baseCoins: number;
  difficulty: Difficulty;
  explanation: string;
  storySnippet?: string;
  cipherType?: CipherType;
  isPassword?: boolean;
  isTerminal?: boolean;
}): void {
  const timeSec = Math.max(1, Math.round((Date.now() - missionStartMs) / 1000));
  const stars = calculateStarRating(hintsUsedCount, mistakesCount);
  const wasAlreadySolved = Boolean(state.save.missionRecords[args.id]);
  const prevLevel = getLevelFromXp(state.save.xp).level;
  const rewards = calculateMissionRewards(args.baseXp, args.baseCoins, stars, args.difficulty, wasAlreadySolved);

  state.save.xp += rewards.xp;
  state.save.coins += rewards.coins;
  state.save.stats.totalSolved++;
  state.save.stats.totalAttempts++;
  state.save.stats.totalHintsUsed += hintsUsedCount;

  if (args.cipherType) {
    state.save.stats.cipherSolvedByType[args.cipherType] =
      (state.save.stats.cipherSolvedByType[args.cipherType] ?? 0) + 1;
  }
  if (args.isPassword) state.save.stats.passwordsCracked++;
  if (args.isTerminal) state.save.stats.terminalsBreached++;

  if (mistakesCount === 0) {
    state.save.stats.currentStreak++;
    state.save.stats.bestStreak = Math.max(state.save.stats.bestStreak, state.save.stats.currentStreak);
  } else {
    state.save.stats.currentStreak = 0;
  }

  if (state.isDailyRun) {
    const today = getTodayKey();
    if (!state.save.stats.dailyCompletedDates.includes(today)) {
      state.save.stats.dailyCompletedDates.push(today);
    }
  }

  recordMissionCompletion(
    state.save,
    args.id,
    args.missionNumber,
    stars,
    rewards.score,
    timeSec,
    hintsUsedCount,
    mistakesCount,
  );

  const newAchievements = checkAndAwardAchievements(state.save);
  const newLevel = getLevelFromXp(state.save.xp).level;
  persistSave(state.save);

  sound.fanfare();
  if (newLevel > prevLevel) sound.levelUp();
  canvasBg.burst(0.5, 0.42, '#00FF9C', 32);

  lastCompletion = {
    missionTitle: args.title,
    modeLabel: args.modeLabel,
    stars,
    xpEarned: rewards.xp,
    coinsEarned: rewards.coins,
    score: rewards.score,
    timeSec,
    hintsUsed: hintsUsedCount,
    mistakes: mistakesCount,
    explanation: args.explanation,
    storySnippet: args.storySnippet,
    newAchievements,
    leveledUp: newLevel > prevLevel,
    newLevel,
    nextMissionNumber: args.missionNumber !== undefined ? args.missionNumber + 1 : undefined,
    isReplay: wasAlreadySolved,
    isCampaignFinal: args.missionNumber === 50,
  };
  activeModal = 'completion';
  render();
}

function handleUseHint(): void {
  if (activeModal !== 'none') return;
  if (state.screen === 'cipher' && state.activeCipher) {
    if (state.hintsRevealed >= state.activeCipher.hints.length) return;
    if (state.hintsRevealed > 0 && state.save.hintsBalance <= 0) {
      state.feedback = { text: 'No hint charges remaining. Earn or buy more hints with coins.', tone: 'info' };
      sound.error();
      render();
      return;
    }
    if (state.hintsRevealed > 0) state.save.hintsBalance--;
    state.hintsRevealed++;
    hintsUsedCount++;
    persistSave(state.save);
    sound.hint();
    render();
  } else if (state.screen === 'password' && state.activePassword) {
    if (state.hintsRevealed >= 1) return;
    state.hintsRevealed = 1;
    hintsUsedCount++;
    sound.hint();
    render();
  } else if (state.screen === 'terminal' && state.activeTerminal) {
    if (state.hintsRevealed >= state.activeTerminal.hints.length) return;
    state.hintsRevealed++;
    hintsUsedCount++;
    sound.hint();
    render();
  }
}

function startTimeAttack(): void {
  sound.unlock();
  sound.click();
  stopTimeAttackLoop();
  state.isTimeAttackActive = true;
  state.taTimeLeft = 60;
  state.taScore = 0;
  state.taSolved = 0;
  state.taCombo = 0;
  state.taMaxCombo = 0;
  state.taFeedback = null;
  state.taHintVisible = false;
  state.taPuzzle = generateCipherPuzzle({
    difficulty: 'analyst',
    identifyCipher: false,
    avoidRepeats: true,
    idPrefix: 'ta',
  });
  activeModal = 'none';
  state.screen = 'timeattack';
  render();
  document.getElementById('ta-answer-input')?.focus();

  taIntervalId = window.setInterval(() => {
    if (paused || activeModal !== 'none' || !state.isTimeAttackActive) return;
    state.taTimeLeft = Math.max(0, state.taTimeLeft - 1);
    const valEl = document.getElementById('ta-timer-val');
    if (valEl) {
      valEl.textContent = `${state.taTimeLeft}s`;
      if (state.taTimeLeft <= 10) valEl.parentElement?.classList.add('ta-urgent');
    }
    if (state.taTimeLeft <= 10 && state.taTimeLeft > 0) sound.timerTick(true);
    if (state.taTimeLeft <= 0) {
      endTimeAttack();
    }
  }, 1000);
}

function stopTimeAttackLoop(): void {
  if (taIntervalId !== null) {
    window.clearInterval(taIntervalId);
    taIntervalId = null;
  }
  state.isTimeAttackActive = false;
}

function endTimeAttack(): void {
  const finalScore = state.taScore;
  const finalSolved = state.taSolved;
  const finalCombo = state.taMaxCombo;
  stopTimeAttackLoop();

  const isNewBest = finalScore > state.save.stats.timeAttackBestScore;
  const coinsEarned = Math.round(finalScore / 8);
  const xpEarned = Math.round(finalScore / 4);

  state.save.coins += coinsEarned;
  state.save.xp += xpEarned;
  state.save.stats.timeAttackRuns++;
  state.save.stats.timeAttackBestScore = Math.max(state.save.stats.timeAttackBestScore, finalScore);
  state.save.stats.timeAttackBestCombo = Math.max(state.save.stats.timeAttackBestCombo, finalCombo);
  addLeaderboardEntry(state.save, {
    codename: state.save.settings.codename || 'OPERATOR',
    score: finalScore,
    solved: finalSolved,
    maxCombo: finalCombo,
    difficulty: state.save.settings.difficulty,
  });
  checkAndAwardAchievements(state.save);
  persistSave(state.save);

  sound.fanfare();
  if (finalScore > 0) canvasBg.burst(0.5, 0.35, '#00D4FF', 26);

  lastTaResult = {
    score: finalScore,
    solved: finalSolved,
    maxCombo: finalCombo,
    coinsEarned,
    xpEarned,
    isNewBest,
  };
  activeModal = 'ta-result';
  render();
}

function nextTimeAttackPuzzle(): void {
  const diff: Difficulty = state.taSolved >= 6 ? 'phantom' : state.taSolved >= 3 ? 'agent' : 'analyst';
  state.taPuzzle = generateCipherPuzzle({
    difficulty: diff,
    identifyCipher: false,
    avoidRepeats: true,
    idPrefix: 'ta',
  });
  state.taHintVisible = false;
}

function togglePause(): void {
  if (state.screen === 'startup') return;
  if (activeModal === 'completion' || activeModal === 'ta-result') return;
  if (activeModal === 'reset') {
    activeModal = 'none';
    render();
    return;
  }
  paused = !paused;
  activeModal = paused ? 'pause' : 'none';
  sound.click();
  render();
}

function pulseShake(selector: string): void {
  const el = document.querySelector(selector);
  if (!el) return;
  el.classList.remove('shake');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('shake');
}

// Click delegation
document.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement | null)?.closest('button');
  if (!target) return;
  if (target.disabled) return;
  sound.unlock();

  const nav = target.dataset.nav as ScreenId | undefined;
  if (nav) {
    sound.click();
    navigate(nav);
    return;
  }

  const chapter = target.dataset.chapter;
  if (chapter) {
    sound.click();
    state.selectedChapter = Number(chapter);
    render();
    return;
  }

  const selectCipher = target.dataset.selectCipher as CipherType | undefined;
  if (selectCipher) {
    sound.click();
    state.selectedCipherGuess = selectCipher;
    render();
    return;
  }

  const cipherFilter = target.dataset.cipherFilter as CipherType | 'random' | undefined;
  if (cipherFilter) {
    sound.click();
    state.cipherFilter = cipherFilter;
    openCipherPuzzle(
      generateCipherPuzzle({
        type: cipherFilter === 'random' ? undefined : cipherFilter,
        difficulty: state.save.settings.difficulty,
        identifyCipher: cipherFilter === 'random',
        allowMultiLayer: true,
        avoidRepeats: true,
      }),
    );
    return;
  }

  const helperTab = target.dataset.helperTab as CipherType | undefined;
  if (helperTab) {
    sound.click();
    state.helperState.activeTool = helperTab;
    render();
    return;
  }

  const vaultId = target.dataset.selectVault;
  if (vaultId) {
    sound.click();
    const v = STANDALONE_PASSWORD_PUZZLES.find((item) => item.id === vaultId);
    if (v) openPasswordVault(v);
    return;
  }

  const termId = target.dataset.selectTerminal;
  if (termId) {
    sound.click();
    const t = STANDALONE_TERMINAL_MISSIONS.find((item) => item.id === termId);
    if (t) openTerminalMission(t);
    return;
  }

  const quickCmd = target.dataset.quickCmd;
  if (quickCmd && state.activeTerminal) {
    const input = document.getElementById('terminal-input') as HTMLInputElement | null;
    if (input) {
      input.value = quickCmd;
      input.form?.requestSubmit();
    }
    return;
  }

  const vkbKey = target.dataset.vkbKey;
  if (vkbKey) {
    const wrap = target.closest('.vkb') as HTMLElement | null;
    const selector = wrap?.dataset.vkbTarget;
    const input = selector ? (document.querySelector(selector) as HTMLInputElement | null) : null;
    if (input) {
      sound.keyTick();
      applyVirtualKey(input, vkbKey, () => input.form?.requestSubmit());
    }
    return;
  }

  if (target.hasAttribute('data-helper-copy')) {
    const out = computeHelperPreview(state.helperState);
    const input = document.getElementById('cipher-answer-input') as HTMLInputElement | null;
    if (input && out) {
      input.value = out;
      sound.click();
      input.focus();
    }
    return;
  }

  const action = target.dataset.action;
  if (!action) return;

  switch (action) {
    case 'start-campaign':
      startCampaignNext();
      break;
    case 'open-cipher-mode':
      sound.click();
      openCipherPuzzle(
        generateCipherPuzzle({
          type: state.cipherFilter === 'random' ? undefined : state.cipherFilter,
          difficulty: state.save.settings.difficulty,
          identifyCipher: state.cipherFilter === 'random',
          allowMultiLayer: true,
          avoidRepeats: true,
        }),
      );
      break;
    case 'new-cipher':
      sound.click();
      openCipherPuzzle(
        generateCipherPuzzle({
          type: state.cipherFilter === 'random' ? undefined : state.cipherFilter,
          difficulty: state.save.settings.difficulty,
          identifyCipher: state.cipherFilter === 'random',
          allowMultiLayer: true,
          avoidRepeats: true,
        }),
      );
      break;
    case 'open-password-mode':
      sound.click();
      openPasswordVault(STANDALONE_PASSWORD_PUZZLES[0]);
      break;
    case 'open-terminal-mode':
      sound.click();
      openTerminalMission(STANDALONE_TERMINAL_MISSIONS[0]);
      break;
    case 'start-daily':
      sound.click();
      openCipherPuzzle(generateDailyChallenge(getTodayKey()), true);
      break;
    case 'launch-campaign-mission': {
      sound.click();
      const num = Number(target.dataset.missionNum);
      const mission = getMissionByNumber(num);
      if (mission) launchMission(mission);
      break;
    }
    case 'use-hint':
      handleUseHint();
      break;
    case 'toggle-helper':
      sound.click();
      state.helperOpen = !state.helperOpen;
      render();
      break;
    case 'copy-ciphertext':
      if (state.activeCipher) {
        sound.click();
        state.helperOpen = true;
        state.helperState.sampleInput = state.activeCipher.ciphertext;
        render();
      }
      break;
    case 'toggle-sound':
      state.save.settings.soundEnabled = !state.save.settings.soundEnabled;
      sound.setConfig(state.save.settings.soundEnabled, state.save.settings.volume);
      if (state.save.settings.soundEnabled) sound.click();
      persistSave(state.save);
      render();
      break;
    case 'toggle-rain':
      sound.click();
      state.save.settings.digitalRain = !state.save.settings.digitalRain;
      canvasBg.setPreferences(state.save.settings.digitalRain, state.save.settings.reducedMotion);
      persistSave(state.save);
      render();
      break;
    case 'buy-hint':
      if (buyHintPack(state.save, 1, 35)) {
        sound.success();
        persistSave(state.save);
        render();
      }
      break;
    case 'pause':
      togglePause();
      break;
    case 'resume':
      paused = false;
      activeModal = 'none';
      sound.click();
      render();
      break;
    case 'restart-active':
      paused = false;
      activeModal = 'none';
      if (state.screen === 'cipher' && state.activeCipher) openCipherPuzzle(state.activeCipher, state.isDailyRun);
      else if (state.screen === 'password' && state.activePassword) openPasswordVault(state.activePassword);
      else if (state.screen === 'terminal' && state.activeTerminal) openTerminalMission(state.activeTerminal);
      else if (state.screen === 'timeattack') startTimeAttack();
      break;
    case 'go-menu':
      navigate('menu');
      break;
    case 'go-after-complete':
      activeModal = 'none';
      if (state.activeCipher?.missionNumber || state.activePassword?.missionNumber || state.activeTerminal?.missionNumber) {
        navigate('campaign');
      } else {
        navigate('menu');
      }
      break;
    case 'next-mission': {
      const nextNum = Number(target.dataset.missionNum);
      const nextM = getMissionByNumber(nextNum);
      if (nextM) {
        state.selectedChapter = nextM.chapter ?? state.selectedChapter;
        launchMission(nextM);
      }
      break;
    }
    case 'replay-mission':
      activeModal = 'none';
      if (state.screen === 'cipher' && state.activeCipher) openCipherPuzzle(state.activeCipher, state.isDailyRun);
      else if (state.screen === 'password' && state.activePassword) openPasswordVault(state.activePassword);
      else if (state.screen === 'terminal' && state.activeTerminal) openTerminalMission(state.activeTerminal);
      break;
    case 'play-again':
      activeModal = 'none';
      if (state.screen === 'cipher') {
        openCipherPuzzle(
          generateCipherPuzzle({
            type: state.cipherFilter === 'random' ? undefined : state.cipherFilter,
            difficulty: state.save.settings.difficulty,
            identifyCipher: state.cipherFilter === 'random',
            avoidRepeats: true,
          }),
        );
      } else if (state.screen === 'password') {
        const nextIdx = (STANDALONE_PASSWORD_PUZZLES.findIndex((v) => v.id === state.activePassword?.id) + 1) % STANDALONE_PASSWORD_PUZZLES.length;
        openPasswordVault(STANDALONE_PASSWORD_PUZZLES[nextIdx]);
      } else if (state.screen === 'terminal') {
        const nextIdx = (STANDALONE_TERMINAL_MISSIONS.findIndex((t) => t.id === state.activeTerminal?.id) + 1) % STANDALONE_TERMINAL_MISSIONS.length;
        openTerminalMission(STANDALONE_TERMINAL_MISSIONS[nextIdx]);
      }
      break;
    case 'start-timeattack':
    case 'restart-timeattack':
      startTimeAttack();
      break;
    case 'ta-hint':
      if (!state.taHintVisible && state.taPuzzle) {
        state.taHintVisible = true;
        state.taTimeLeft = Math.max(1, state.taTimeLeft - 3);
        sound.hint();
        render();
      }
      break;
    case 'ta-skip':
      state.taCombo = 0;
      nextTimeAttackPuzzle();
      state.taFeedback = { text: 'Skipped — combo reset.', tone: 'info' };
      sound.click();
      render();
      document.getElementById('ta-answer-input')?.focus();
      break;
    case 'ta-quit':
      endTimeAttack();
      break;
    case 'open-reset-modal':
      activeModal = 'reset';
      render();
      break;
    case 'cancel-modal':
      activeModal = 'none';
      render();
      break;
    case 'confirm-reset': {
      const fresh = createDefaultSave();
      Object.assign(state.save, fresh);
      persistSave(state.save);
      sound.setConfig(fresh.settings.soundEnabled, fresh.settings.volume);
      canvasBg.setPreferences(fresh.settings.digitalRain, fresh.settings.reducedMotion);
      activeModal = 'none';
      state.selectedChapter = 1;
      navigate('menu');
      break;
    }
  }
});

// Form submissions
document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement;
  const kind = form.dataset.form;
  if (!kind) return;
  e.preventDefault();
  sound.unlock();

  if (kind === 'cipher-submit' && state.activeCipher) {
    const input = document.getElementById('cipher-answer-input') as HTMLInputElement | null;
    const submitted = input?.value ?? '';
    if (!submitted.trim()) {
      state.feedback = { text: 'Enter your decoded message before submitting.', tone: 'error' };
      sound.error();
      render();
      pulseShake('.panel-highlight');
      return;
    }
    if (state.activeCipher.identifyCipher && !state.selectedCipherGuess) {
      state.feedback = { text: 'Select the cipher technique in Step 1 before submitting.', tone: 'error' };
      sound.error();
      render();
      return;
    }

    const res = checkCipherAnswer(
      submitted,
      state.activeCipher.answer,
      state.activeCipher.identifyCipher,
      state.selectedCipherGuess,
      state.activeCipher.primaryType,
    );

    if (res.ok) {
      finishActiveMission({
        id: state.activeCipher.id,
        title: state.activeCipher.title,
        modeLabel: state.isDailyRun ? 'Daily Transmission Cleared' : state.activeCipher.missionNumber ? 'Mission Complete' : 'Signal Decoded',
        missionNumber: state.activeCipher.missionNumber,
        baseXp: state.activeCipher.xpReward,
        baseCoins: state.activeCipher.coinReward,
        difficulty: state.activeCipher.difficulty,
        explanation: state.activeCipher.explanation,
        storySnippet: state.activeCipher.storySnippet,
        cipherType: state.activeCipher.primaryType,
      });
    } else {
      mistakesCount++;
      state.save.stats.totalAttempts++;
      state.save.stats.currentStreak = 0;
      persistSave(state.save);
      sound.error();
      const msg = !res.typeOk && res.messageOk
        ? 'Decoded message is right, but the selected cipher type is incorrect.'
        : !res.typeOk
        ? 'Incorrect cipher type and decoded message. Try the Cipher Tools or a hint.'
        : 'Not quite right. Double-check spacing and letter shifts.';
      state.feedback = { text: msg, tone: 'error' };
      render();
      const restored = document.getElementById('cipher-answer-input') as HTMLInputElement | null;
      if (restored) {
        restored.value = submitted;
        restored.focus();
      }
      pulseShake('.panel-highlight');
    }
  }

  if (kind === 'password-submit' && state.activePassword) {
    const input = document.getElementById('password-answer-input') as HTMLInputElement | null;
    const submitted = normalizeAnswer(input?.value ?? '');
    const stage = state.activePassword.stages[state.passwordStageIdx];
    if (!submitted) {
      state.feedback = { text: 'Enter a code to test this seal.', tone: 'error' };
      sound.error();
      render();
      return;
    }

    if (submitted === normalizeAnswer(stage.answer)) {
      sound.vaultUnlock();
      if (state.passwordStageIdx + 1 < state.activePassword.stages.length) {
        state.passwordStageIdx++;
        state.hintsRevealed = 0;
        state.feedback = { text: `Seal unlocked! ${stage.explanation}`, tone: 'success' };
        canvasBg.burst(0.5, 0.45, '#00D4FF', 16);
        render();
        document.getElementById('password-answer-input')?.focus();
      } else {
        const lastExpl = state.activePassword.stages.map((s) => s.explanation).join(' ');
        finishActiveMission({
          id: state.activePassword.id,
          title: state.activePassword.title,
          modeLabel: state.activePassword.missionNumber ? 'Mission Complete' : 'Vault Unlocked',
          missionNumber: state.activePassword.missionNumber,
          baseXp: state.activePassword.xpReward,
          baseCoins: state.activePassword.coinReward,
          difficulty: state.activePassword.difficulty,
          explanation: lastExpl,
          storySnippet: state.activePassword.storySnippet,
          isPassword: true,
        });
      }
    } else {
      mistakesCount++;
      state.save.stats.totalAttempts++;
      persistSave(state.save);
      sound.error();
      state.feedback = { text: 'Access denied — code does not match the vault clues.', tone: 'error' };
      render();
      document.getElementById('password-answer-input')?.focus();
      pulseShake('.panel-highlight');
    }
  }

  if (kind === 'terminal-submit' && state.activeTerminal) {
    const input = document.getElementById('terminal-input') as HTMLInputElement | null;
    const raw = input?.value ?? '';
    if (!raw.trim()) return;
    sound.keyTick();
    state.terminalLines.push({ text: `${state.activeTerminal.user}@aegis:~$ ${raw}`, tone: 'cmd' });
    const res = executeTerminalCommand(raw, state.activeTerminal);
    if (res.clear) {
      state.terminalLines = [];
    } else {
      for (const line of res.output) {
        state.terminalLines.push({ text: line, tone: res.tone ?? 'normal' });
      }
    }
    if (res.solved) {
      finishActiveMission({
        id: state.activeTerminal.id,
        title: state.activeTerminal.title,
        modeLabel: state.activeTerminal.missionNumber ? 'Mission Complete' : 'Node Breached',
        missionNumber: state.activeTerminal.missionNumber,
        baseXp: state.activeTerminal.xpReward,
        baseCoins: state.activeTerminal.coinReward,
        difficulty: state.activeTerminal.difficulty,
        explanation: state.activeTerminal.explanation,
        storySnippet: state.activeTerminal.storySnippet,
        isTerminal: true,
      });
    } else {
      if (res.tone === 'error') {
        mistakesCount++;
        sound.error();
      }
      render();
      document.getElementById('terminal-input')?.focus();
    }
  }

  if (kind === 'ta-submit' && state.taPuzzle && state.isTimeAttackActive) {
    const input = document.getElementById('ta-answer-input') as HTMLInputElement | null;
    const submitted = input?.value ?? '';
    if (!submitted.trim()) return;
    if (normalizeAnswer(submitted) === normalizeAnswer(state.taPuzzle.answer)) {
      state.taSolved++;
      state.taCombo++;
      state.taMaxCombo = Math.max(state.taMaxCombo, state.taCombo);
      const mult = calculateComboMultiplier(state.taCombo);
      const gained = 100 * mult;
      state.taScore += gained;
      state.taTimeLeft = Math.min(90, state.taTimeLeft + 3);
      state.taFeedback = { text: `+${gained} pts (${mult}x combo) · +3s bonus`, tone: 'success' };
      sound.success();
      canvasBg.burst(0.5, 0.36, '#00FF9C', 14);
      nextTimeAttackPuzzle();
      render();
      document.getElementById('ta-answer-input')?.focus();
    } else {
      state.taCombo = 0;
      state.taFeedback = { text: 'Incorrect — combo reset. Try again!', tone: 'error' };
      sound.error();
      render();
      const restored = document.getElementById('ta-answer-input') as HTMLInputElement | null;
      if (restored) {
        restored.value = submitted;
        restored.focus();
      }
      pulseShake('.panel-highlight');
    }
  }
});

// Input & settings live handlers (no full re-render on keystrokes so focus never jumps)
document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.hasAttribute('data-helper-shift')) {
    state.helperState.shift = Number(el.value);
    render();
    return;
  }
  if (el.hasAttribute('data-helper-vig-key')) {
    state.helperState.vigenereKey = el.value.toUpperCase();
    updateHelperOutputOnly();
    return;
  }
  if (el.hasAttribute('data-helper-sub-key')) {
    state.helperState.subKeyword = el.value.toUpperCase();
    updateHelperOutputOnly();
    return;
  }
  if (el.hasAttribute('data-helper-input')) {
    state.helperState.sampleInput = el.value;
    updateHelperOutputOnly();
    return;
  }

  const setting = el.dataset.setting;
  if (setting === 'codename') {
    state.save.settings.codename = el.value.toUpperCase() || 'OPERATOR';
    persistSave(state.save);
  } else if (setting === 'volume') {
    state.save.settings.volume = Number(el.value) / 100;
    sound.setConfig(state.save.settings.soundEnabled, state.save.settings.volume);
    persistSave(state.save);
  }
});

document.addEventListener('change', (e) => {
  const el = e.target as HTMLSelectElement;
  const setting = el.dataset.setting;
  if (!setting) return;
  if (setting === 'difficulty') {
    state.save.settings.difficulty = el.value as Difficulty;
  } else if (setting === 'showVirtualKeyboard') {
    state.save.settings.showVirtualKeyboard = el.value as 'auto' | 'always' | 'off';
  }
  persistSave(state.save);
  render();
});

function updateHelperOutputOnly(): void {
  const outEl = document.querySelector('[data-helper-output]');
  if (!outEl) return;
  const preview = computeHelperPreview(state.helperState);
  outEl.textContent = preview || '—';
}

// Keyboard shortcuts: Enter on startup, H for hints, Esc to pause, M to mute
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

  if (state.screen === 'startup' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    startCampaignNext();
    return;
  }

  if (e.key === 'Escape') {
    e.preventDefault();
    togglePause();
    return;
  }

  if (!isTyping && (e.key === 'h' || e.key === 'H')) {
    e.preventDefault();
    handleUseHint();
    return;
  }

  if (!isTyping && (e.key === 'm' || e.key === 'M')) {
    e.preventDefault();
    state.save.settings.soundEnabled = !state.save.settings.soundEnabled;
    sound.setConfig(state.save.settings.soundEnabled, state.save.settings.volume);
    persistSave(state.save);
    render();
  }
});

// Track resize for mobile virtual keyboard auto-toggle
window.addEventListener('resize', () => {
  const shouldShow = shouldShowVirtualKeyboard();
  if (shouldShow !== state.showVirtualKeyboard) {
    state.showVirtualKeyboard = shouldShow;
    render();
  }
});

// Track active play seconds unobtrusively
playTimeIntervalId = window.setInterval(() => {
  if (state.screen !== 'startup' && !paused) {
    state.save.stats.totalPlaySeconds++;
    if (state.save.stats.totalPlaySeconds % 15 === 0) persistSave(state.save);
  }
}, 1000);

window.addEventListener('beforeunload', () => {
  persistSave(state.save);
  if (playTimeIntervalId !== null) window.clearInterval(playTimeIntervalId);
  canvasBg.destroy();
});

// Support ?autostart=1 to skip title screen cleanly
const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') {
  state.screen = 'menu';
}
render();
