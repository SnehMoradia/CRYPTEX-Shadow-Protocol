import { CAMPAIGN_MISSIONS, CHAPTERS, getMissionsByChapter } from '../campaign';
import { CIPHER_META, CIPHER_TYPES, formatLayerSummary } from '../ciphers';
import { ACHIEVEMENTS, getCampaignProgress, getLevelFromXp, getTodayKey } from '../progression';
import { STANDALONE_PASSWORD_PUZZLES } from '../puzzles';
import { STANDALONE_TERMINAL_MISSIONS } from '../terminalData';
import type {
  CipherPuzzle,
  CipherType,
  Difficulty,
  PasswordPuzzle,
  SaveData,
  ScreenId,
  TerminalMission,
} from '../types';
import { type CipherHelperState, escapeAttr, escapeHtml, renderCipherHelperHtml } from './cipherHelper';
import { brandLockupSvg, iconSvg, starRowHtml } from './icons';
import { renderVirtualKeyboardHtml } from './virtualKeyboard';

export interface ActiveTerminalLine {
  text: string;
  tone: 'normal' | 'cmd' | 'accent' | 'success' | 'error';
}

export interface UIState {
  screen: ScreenId;
  save: SaveData;
  selectedChapter: number;
  cipherFilter: CipherType | 'random';
  activeCipher: CipherPuzzle | null;
  activePassword: PasswordPuzzle | null;
  activeTerminal: TerminalMission | null;
  passwordStageIdx: number;
  selectedCipherGuess: CipherType | null;
  hintsRevealed: number;
  helperOpen: boolean;
  helperState: CipherHelperState;
  feedback: { text: string; tone: 'error' | 'success' | 'info' } | null;
  terminalLines: ActiveTerminalLine[];
  showVirtualKeyboard: boolean;
  isDailyRun: boolean;
  isTimeAttackActive: boolean;
  taTimeLeft: number;
  taScore: number;
  taSolved: number;
  taCombo: number;
  taMaxCombo: number;
  taPuzzle: CipherPuzzle | null;
  taFeedback: { text: string; tone: 'error' | 'success' | 'info' } | null;
  taHintVisible: boolean;
}

export function renderTopBar(state: UIState): string {
  const lvl = getLevelFromXp(state.save.xp);
  const links: { id: ScreenId; label: string }[] = [
    { id: 'menu', label: 'Modes' },
    { id: 'campaign', label: 'Campaign' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'achievements', label: 'Badges' },
    { id: 'stats', label: 'Stats' },
  ];

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="topbar-brand" data-nav="menu">CRYPTEX</button>
        <nav class="topbar-nav" aria-label="Game sections">
          ${links
            .map(
              (l) =>
                `<button type="button" class="nav-link ${state.screen === l.id ? 'active' : ''}" data-nav="${l.id}">${l.label}</button>`,
            )
            .join('')}
        </nav>
      </div>
      <div class="topbar-right">
        <div class="hud-readout tabular" aria-label="Player resources">
          <span class="hud-item" title="Level"><span class="accent-cyan">LV ${lvl.level}</span></span>
          <span class="hud-item" title="Coins">${iconSvg('coin', 15)} <span>${state.save.coins}</span></span>
          <span class="hud-item" title="Hints available">${iconSvg('hint', 15)} <span>${state.save.hintsBalance}</span></span>
        </div>
        <button type="button" class="icon-btn" data-action="toggle-sound" aria-label="${state.save.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}" title="Mute (M)">
          ${iconSvg(state.save.settings.soundEnabled ? 'sound-on' : 'sound-off', 18)}
        </button>
        <button type="button" class="icon-btn" data-nav="settings" aria-label="Settings" title="Settings">
          ${iconSvg('settings', 18)}
        </button>
        <button type="button" class="icon-btn" data-action="pause" aria-label="Pause game" title="Pause (Esc)">
          ${iconSvg('pause', 18)}
        </button>
      </div>
    </header>
  `;
}

export function renderStartupScreen(state: UIState): string {
  const camp = getCampaignProgress(state.save);
  return `
    <main class="startup-screen">
      <div class="startup-art-wrap" aria-hidden="true">
        <img class="startup-art-img" src="/src/assets/images/title_key_art_1798285694808.jpg" alt="" referrerpolicy="no-referrer" />
        <div class="startup-art-scrim"></div>
      </div>
      <section class="startup-content">
        ${brandLockupSvg()}
        <p class="startup-lead">
          Decode intercepted transmissions, crack digital vaults, and infiltrate simulated logs across 50 progressive missions to expose SHADOW.
        </p>
        <div class="startup-actions">
          <button type="button" class="btn-primary btn-lg" data-start="true" data-action="start-campaign">
            ${camp.completed > 0 ? 'Continue Game' : 'Play Game'}
          </button>
          <button type="button" class="btn-secondary btn-lg" data-nav="menu">Game Modes</button>
          <button type="button" class="btn-ghost btn-lg" data-nav="dashboard">Dashboard</button>
        </div>
      </section>
      <div class="startup-hints" aria-hidden="true">
        Enter Start &nbsp;·&nbsp; H Hint &nbsp;·&nbsp; Esc Pause &nbsp;·&nbsp; M Mute
      </div>
    </main>
  `;
}

export function renderMainMenu(state: UIState): string {
  const camp = getCampaignProgress(state.save);
  const todayKey = getTodayKey();
  const dailyDone = state.save.stats.dailyCompletedDates.includes(todayKey);

  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <h1 class="screen-title">Choose a Game Mode</h1>
          <p class="screen-subtitle">Five playable cryptography and cybersecurity modes. All progress saves offline in your browser.</p>
        </div>
        <button type="button" class="btn-secondary" data-action="buy-hint" ${state.save.coins < 35 ? 'disabled' : ''}>
          ${iconSvg('hint', 16)} Buy Hint (35c)
        </button>
      </div>

      <section class="mode-grid" aria-label="Game modes">
        <button type="button" class="mode-card mode-card-wide" data-nav="campaign">
          <div>
            <div class="mode-card-icon">${iconSvg('compass', 26)}</div>
            <h2 class="mode-card-title">Story Campaign</h2>
            <p class="mode-card-desc">50 progressive missions across 5 chapters. Crack ciphers, breach vaults, trace terminal logs, and complete SHADOW PROTOCOL.</p>
          </div>
          <div class="mode-card-meta tabular">${camp.completed} / ${camp.total} missions · ${camp.stars} / ${camp.maxStars} stars</div>
        </button>

        <button type="button" class="mode-card" data-action="open-cipher-mode">
          <div>
            <div class="mode-card-icon">${iconSvg('key', 26)}</div>
            <h2 class="mode-card-title">Cipher Breaker</h2>
            <p class="mode-card-desc">Randomized puzzles for Caesar, Atbash, Vigenère, Substitution, Morse, Binary, Hex, and Base64.</p>
          </div>
          <div class="mode-card-meta">8 Ciphers · Practice &amp; Ranked</div>
        </button>

        <button type="button" class="mode-card" data-action="open-password-mode">
          <div>
            <div class="mode-card-icon">${iconSvg('lock', 26)}</div>
            <h2 class="mode-card-title">Password Cracker</h2>
            <p class="mode-card-desc">Solve logical clues, missing characters, and multi-stage combinations to unlock digital vaults.</p>
          </div>
          <div class="mode-card-meta tabular">${state.save.stats.passwordsCracked} vaults cracked</div>
        </button>

        <button type="button" class="mode-card" data-action="open-terminal-mode">
          <div>
            <div class="mode-card-icon">${iconSvg('terminal', 26)}</div>
            <h2 class="mode-card-title">Hacker Terminal</h2>
            <p class="mode-card-desc">Simulated shell environment. Inspect fictional logs, run decode tools, and extract access codes.</p>
          </div>
          <div class="mode-card-meta tabular">${state.save.stats.terminalsBreached} nodes breached</div>
        </button>

        <button type="button" class="mode-card" data-nav="timeattack">
          <div>
            <div class="mode-card-icon">${iconSvg('bolt', 26)}</div>
            <h2 class="mode-card-title">Time Attack</h2>
            <p class="mode-card-desc">60-second rapid cipher blitz with combo multipliers, escalating difficulty, and local high scores.</p>
          </div>
          <div class="mode-card-meta tabular">Best: ${state.save.stats.timeAttackBestScore} pts</div>
        </button>
      </section>

      <section class="daily-strip">
        <div>
          <div class="section-kicker">Daily Challenge · ${todayKey}</div>
          <h3 style="margin:0; font-family:var(--font-display); font-size:1.2rem;">
            ${dailyDone ? 'Completed for today' : 'Classified Daily Transmission Ready'}
          </h3>
          <p class="muted" style="margin:4px 0 0; font-size:0.9rem;">
            ${dailyDone ? 'Come back tomorrow for a fresh deterministic transmission or replay any campaign chapter.' : 'Identify the cipher and decode today’s signal for 220 XP and 125 coins.'}
          </p>
        </div>
        <button type="button" class="${dailyDone ? 'btn-secondary' : 'btn-primary'}" data-action="start-daily">
          ${iconSvg('calendar', 16)} ${dailyDone ? 'Replay Daily' : 'Start Daily Challenge'}
        </button>
      </section>

      <section class="quick-links-row" aria-label="Player progression">
        <button type="button" class="quick-link-card" data-nav="dashboard">
          <span class="accent-cyan">${iconSvg('shield', 22)}</span>
          <div>
            <strong>Player Dashboard</strong>
            <div class="muted" style="font-size:13px;">Rank, XP, streaks &amp; resume</div>
          </div>
        </button>
        <button type="button" class="quick-link-card" data-nav="achievements">
          <span class="accent-gold">${iconSvg('trophy', 22)}</span>
          <div>
            <strong>Achievement Center</strong>
            <div class="muted tabular" style="font-size:13px;">${state.save.achievements.length} / ${ACHIEVEMENTS.length} unlocked</div>
          </div>
        </button>
        <button type="button" class="quick-link-card" data-nav="stats">
          <span class="accent-green">${iconSvg('chart', 22)}</span>
          <div>
            <strong>Player Statistics</strong>
            <div class="muted tabular" style="font-size:13px;">${state.save.stats.totalSolved} total solved</div>
          </div>
        </button>
      </section>
    </main>
  `;
}

export function renderDashboard(state: UIState): string {
  const lvl = getLevelFromXp(state.save.xp);
  const camp = getCampaignProgress(state.save);
  const accuracy =
    state.save.stats.totalAttempts > 0
      ? Math.round((state.save.stats.totalSolved / state.save.stats.totalAttempts) * 100)
      : 0;
  const nextMission = CAMPAIGN_MISSIONS.find((m) => m.missionNumber === state.save.unlockedMission) ?? CAMPAIGN_MISSIONS[0];

  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <h1 class="screen-title">${escapeHtml(state.save.settings.codename)}</h1>
          <p class="screen-subtitle">${lvl.title} · Level ${lvl.level} · Difficulty: ${capitalize(state.save.settings.difficulty)}</p>
        </div>
        <button type="button" class="btn-primary" data-action="launch-campaign-mission" data-mission-num="${nextMission.missionNumber}">
          Resume Mission ${nextMission.missionNumber}
        </button>
      </div>

      <section class="panel" style="margin-bottom:20px;">
        <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:10px;">
          <strong>Level ${lvl.level} Progress</strong>
          <span class="mono muted tabular" style="font-size:13px;">${lvl.currentXp} / ${lvl.nextLevelXp} XP</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="transform:scaleX(${lvl.progress.toFixed(3)});"></div>
        </div>
      </section>

      <section class="stat-strip-4 tabular">
        <div class="stat-tile">
          <span class="stat-label">Campaign</span>
          <span class="stat-value accent-cyan">${camp.completed}/50</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Total Stars</span>
          <span class="stat-value accent-gold">${camp.stars}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Accuracy</span>
          <span class="stat-value accent-green">${accuracy}%</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Best Streak</span>
          <span class="stat-value">${state.save.stats.bestStreak}</span>
        </div>
      </section>

      <section class="mode-grid">
        <div class="panel">
          <div class="section-kicker">Vaults &amp; Terminals</div>
          <p style="margin:6px 0;" class="tabular">Password Vaults Cracked: <strong class="accent-cyan">${state.save.stats.passwordsCracked}</strong></p>
          <p style="margin:6px 0;" class="tabular">Terminals Breached: <strong class="accent-green">${state.save.stats.terminalsBreached}</strong></p>
          <p style="margin:6px 0;" class="tabular">Perfect 3-Star Solves: <strong class="accent-gold">${state.save.stats.perfectMissions}</strong></p>
        </div>
        <div class="panel">
          <div class="section-kicker">Time Attack Record</div>
          <p style="margin:6px 0;" class="tabular">Best Score: <strong class="accent-cyan">${state.save.stats.timeAttackBestScore}</strong></p>
          <p style="margin:6px 0;" class="tabular">Highest Combo: <strong class="accent-green">${state.save.stats.timeAttackBestCombo}x</strong></p>
          <p style="margin:6px 0;" class="tabular">Runs Completed: <strong>${state.save.stats.timeAttackRuns}</strong></p>
        </div>
        <div class="panel">
          <div class="section-kicker">Resources</div>
          <p style="margin:6px 0;" class="tabular">Coins: <strong class="accent-green">${state.save.coins}</strong></p>
          <p style="margin:6px 0;" class="tabular">Hints Ready: <strong class="accent-cyan">${state.save.hintsBalance}</strong></p>
          <button type="button" class="btn-secondary" style="margin-top:10px; width:100%;" data-action="buy-hint" ${state.save.coins < 35 ? 'disabled' : ''}>
            Buy +1 Hint (35 coins)
          </button>
        </div>
      </section>
    </main>
  `;
}

export function renderCampaignScreen(state: UIState): string {
  const ch = CHAPTERS.find((c) => c.id === state.selectedChapter) ?? CHAPTERS[0];
  const missions = getMissionsByChapter(ch.id);
  const camp = getCampaignProgress(state.save);
  const chapterDone = missions.filter((m) => Boolean(state.save.missionRecords[m.id])).length;

  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <h1 class="screen-title">Story Campaign</h1>
          <p class="screen-subtitle tabular">${camp.completed} of 50 missions completed · ${camp.stars} of 150 stars earned</p>
        </div>
        <button type="button" class="btn-ghost" data-nav="menu">${iconSvg('back', 16)} Back to Modes</button>
      </div>

      <div class="chapter-tabs" role="tablist" aria-label="Campaign chapters">
        ${CHAPTERS.map(
          (c) =>
            `<button type="button" class="chapter-tab ${c.id === ch.id ? 'active' : ''}" data-chapter="${c.id}">Chapter ${c.id}</button>`,
        ).join('')}
      </div>

      <section class="panel chapter-banner">
        <div>
          <div class="section-kicker">${escapeHtml(ch.subtitle)}</div>
          <h2 style="margin:0; font-family:var(--font-display); font-size:1.4rem;">${escapeHtml(ch.title)}</h2>
          <p class="muted" style="margin:6px 0 0; max-width:65ch;">${escapeHtml(ch.summary)}</p>
        </div>
        <div class="mono accent-cyan tabular" style="font-size:14px;">${chapterDone} / 10 cleared</div>
      </section>

      <section class="mission-grid" aria-label="Missions in ${escapeAttr(ch.title)}">
        ${missions
          .map((m) => {
            const num = m.missionNumber ?? 1;
            const rec = state.save.missionRecords[m.id];
            const unlocked = num <= state.save.unlockedMission || Boolean(rec);
            const kindLabel =
              m.kind === 'cipher'
                ? CIPHER_META[m.primaryType].short
                : m.kind === 'password'
                ? 'Password Vault'
                : 'Terminal Log';
            return `
              <button type="button" class="mission-card ${rec ? 'completed' : ''} ${!unlocked ? 'locked' : ''}"
                data-action="launch-campaign-mission" data-mission-num="${num}" ${!unlocked ? 'disabled' : ''}>
                <div class="mission-num tabular">${String(num).padStart(2, '0')}</div>
                <div class="mission-info">
                  <div class="mission-title">${escapeHtml(m.title)}</div>
                  <div class="mission-meta">${kindLabel} · ${capitalize(m.difficulty)} · +${m.xpReward} XP</div>
                </div>
                <div>
                  ${unlocked ? starRowHtml(rec?.stars ?? 0, 3, 15) : `<span class="muted" title="Complete earlier mission to unlock">${iconSvg('lock', 18)}</span>`}
                </div>
              </button>
            `;
          })
          .join('')}
      </section>
    </main>
  `;
}

export function renderCipherScreen(state: UIState): string {
  const puzzle = state.activeCipher;
  if (!puzzle) return renderMainMenu(state);

  const isCampaign = puzzle.missionNumber !== undefined;
  const layerHint = puzzle.identifyCipher
    ? 'Cipher type: Hidden — select your guess below'
    : puzzle.layers.map(formatLayerSummary).join(' -> ');

  const feedbackHtml = state.feedback
    ? `<div class="feedback-banner feedback-${state.feedback.tone}" role="status">${escapeHtml(state.feedback.text)}</div>`
    : '';

  const hintsHtml =
    state.hintsRevealed > 0
      ? `<div class="hints-list">
          ${puzzle.hints
            .slice(0, state.hintsRevealed)
            .map((h, i) => `<div class="hint-item">Hint ${i + 1}: ${escapeHtml(h)}</div>`)
            .join('')}
        </div>`
      : '';

  const identifyHtml = puzzle.identifyCipher
    ? `<div style="margin-bottom:16px;">
        <div class="field-label">Step 1: Identify the primary cipher technique</div>
        <div class="identify-grid">
          ${CIPHER_TYPES.map(
            (ct) =>
              `<button type="button" class="choice-btn ${state.selectedCipherGuess === ct ? 'selected' : ''}" data-select-cipher="${ct}">${CIPHER_META[ct].short}</button>`,
          ).join('')}
        </div>
      </div>`
    : '';

  const selectorHtml =
    !isCampaign && !state.isDailyRun
      ? `<div class="cipher-type-grid" aria-label="Filter cipher type">
          <button type="button" class="choice-btn ${state.cipherFilter === 'random' ? 'selected' : ''}" data-cipher-filter="random">Random Mix</button>
          ${CIPHER_TYPES.map(
            (ct) =>
              `<button type="button" class="choice-btn ${state.cipherFilter === ct ? 'selected' : ''}" data-cipher-filter="${ct}">${CIPHER_META[ct].short}</button>`,
          ).join('')}
        </div>`
      : '';

  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <div class="section-kicker">
            ${
              isCampaign
                ? `Mission ${String(puzzle.missionNumber).padStart(2, '0')} · Chapter ${puzzle.chapter}`
                : state.isDailyRun
                ? 'Daily Transmission'
                : 'Cipher Breaker'
            }
          </div>
          <h1 class="screen-title">${escapeHtml(puzzle.title)}</h1>
          <p class="screen-subtitle">${escapeHtml(puzzle.briefing)}</p>
        </div>
        <div style="display:flex; gap:8px;">
          ${!isCampaign && !state.isDailyRun ? `<button type="button" class="btn-secondary" data-action="new-cipher">New Puzzle</button>` : ''}
          <button type="button" class="btn-ghost" data-nav="${isCampaign ? 'campaign' : 'menu'}">${iconSvg('back', 16)} Back</button>
        </div>
      </div>

      ${selectorHtml}

      <section class="panel-highlight">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; font-size:13px;">
          <span class="accent-cyan mono">${escapeHtml(layerHint)}</span>
          <span class="muted tabular">${capitalize(puzzle.difficulty)} · +${puzzle.xpReward} XP · +${puzzle.coinReward}c</span>
        </div>

        <div class="ciphertext-display" data-testid="ciphertext">${escapeHtml(puzzle.ciphertext)}</div>

        ${identifyHtml}

        <form data-form="cipher-submit" autocomplete="off">
          <label class="field-label" for="cipher-answer-input">${puzzle.identifyCipher ? 'Step 2: Enter the decoded message' : 'Enter the decoded message'}</label>
          <div class="answer-row">
            <input id="cipher-answer-input" class="field-input mono" type="text" placeholder="Type decoded plaintext..." autocomplete="off" autocapitalize="characters" spellcheck="false" />
            <button type="submit" class="btn-primary btn-lg">Submit</button>
          </div>
        </form>

        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:14px;">
          <button type="button" class="btn-secondary" data-action="use-hint">
            ${iconSvg('hint', 16)} Hint (H) · ${state.hintsRevealed}/${puzzle.hints.length}
          </button>
          <button type="button" class="btn-secondary" data-action="toggle-helper">
            ${iconSvg('wrench', 16)} ${state.helperOpen ? 'Hide Cipher Tools' : 'Open Cipher Tools'}
          </button>
          <button type="button" class="btn-ghost" data-action="copy-ciphertext">Copy to Tool</button>
        </div>

        ${feedbackHtml}
        ${hintsHtml}
        ${state.helperOpen ? renderCipherHelperHtml(state.helperState) : ''}
        ${state.showVirtualKeyboard ? renderVirtualKeyboardHtml('#cipher-answer-input', 'alpha') : ''}
      </section>
    </main>
  `;
}

export function renderPasswordScreen(state: UIState): string {
  const vault = state.activePassword;
  if (!vault) return renderMainMenu(state);

  const isCampaign = vault.missionNumber !== undefined;
  const stage = vault.stages[state.passwordStageIdx] ?? vault.stages[0];
  const feedbackHtml = state.feedback
    ? `<div class="feedback-banner feedback-${state.feedback.tone}" role="status">${escapeHtml(state.feedback.text)}</div>`
    : '';
  const hintHtml =
    state.hintsRevealed > 0
      ? `<div class="hints-list"><div class="hint-item">Hint: ${escapeHtml(stage.hint)}</div></div>`
      : '';

  const vaultPicker = !isCampaign
    ? `<div class="chapter-tabs">
        ${STANDALONE_PASSWORD_PUZZLES.map(
          (v) =>
            `<button type="button" class="chapter-tab ${v.id === vault.id ? 'active' : ''}" data-select-vault="${v.id}">${escapeHtml(v.title)}</button>`,
        ).join('')}
      </div>`
    : '';

  const isNumericOnly = /^[0-9]+$/.test(stage.answer);

  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <div class="section-kicker">${isCampaign ? `Mission ${String(vault.missionNumber).padStart(2, '0')} · Vault Lock` : `Password Cracker · ${escapeHtml(vault.systemName)}`}</div>
          <h1 class="screen-title">${escapeHtml(vault.title)}</h1>
          <p class="screen-subtitle">${escapeHtml(vault.briefing)}</p>
        </div>
        <button type="button" class="btn-ghost" data-nav="${isCampaign ? 'campaign' : 'menu'}">${iconSvg('back', 16)} Back</button>
      </div>

      ${vaultPicker}

      <section class="vault-split">
        <div class="panel-highlight">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
            <strong class="accent-cyan">${escapeHtml(stage.prompt)}</strong>
            <span class="mono muted tabular" style="font-size:13px;">Seal ${state.passwordStageIdx + 1} / ${vault.stages.length}</span>
          </div>
          <div class="progress-track" style="margin:12px 0 18px;">
            <div class="progress-fill" style="transform:scaleX(${(state.passwordStageIdx / Math.max(1, vault.stages.length)).toFixed(3)});"></div>
          </div>

          <div class="section-kicker">Logical Clues</div>
          <ul class="clue-list">
            ${stage.clues.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          </ul>

          <div class="section-kicker">Target Pattern</div>
          <div class="pattern-box">${escapeHtml(stage.pattern)}</div>

          <form data-form="password-submit" autocomplete="off">
            <label class="field-label" for="password-answer-input">Enter Vault Code</label>
            <div class="answer-row">
              <input id="password-answer-input" class="field-input mono" type="text" placeholder="Enter code..." autocomplete="off" spellcheck="false" />
              <button type="submit" class="btn-primary btn-lg">Unlock Seal</button>
            </div>
          </form>

          <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:14px;">
            <button type="button" class="btn-secondary" data-action="use-hint">${iconSvg('hint', 16)} Hint (H)</button>
          </div>

          ${feedbackHtml}
          ${hintHtml}
          ${state.showVirtualKeyboard ? renderVirtualKeyboardHtml('#password-answer-input', isNumericOnly ? 'numeric' : 'alpha') : ''}
        </div>

        <aside class="vault-art-panel">
          <img class="vault-art-img" src="/src/assets/images/vault_core_1798285695589.jpg" alt="Digital vault lock mechanism" referrerpolicy="no-referrer" />
        </aside>
      </section>
    </main>
  `;
}

export function renderTerminalScreen(state: UIState): string {
  const mission = state.activeTerminal;
  if (!mission) return renderMainMenu(state);
  const isCampaign = mission.missionNumber !== undefined;

  const picker = !isCampaign
    ? `<div class="chapter-tabs">
        ${STANDALONE_TERMINAL_MISSIONS.map(
          (t) =>
            `<button type="button" class="chapter-tab ${t.id === mission.id ? 'active' : ''}" data-select-terminal="${t.id}">${escapeHtml(t.title)}</button>`,
        ).join('')}
      </div>`
    : '';

  const hintsHtml =
    state.hintsRevealed > 0
      ? `<div class="hints-list">
          ${mission.hints
            .slice(0, state.hintsRevealed)
            .map((h, i) => `<div class="hint-item">Hint ${i + 1}: ${escapeHtml(h)}</div>`)
            .join('')}
        </div>`
      : '';

  const linesHtml = state.terminalLines
    .map((line) => `<div class="term-line-${line.tone}">${escapeHtml(line.text)}</div>`)
    .join('');

  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <div class="section-kicker">${isCampaign ? `Mission ${String(mission.missionNumber).padStart(2, '0')} · Terminal Breach` : 'Simulated Hacker Terminal'}</div>
          <h1 class="screen-title">${escapeHtml(mission.title)}</h1>
          <p class="screen-subtitle">${escapeHtml(mission.objective)}</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn-secondary" data-action="use-hint">${iconSvg('hint', 16)} Hint (H)</button>
          <button type="button" class="btn-ghost" data-nav="${isCampaign ? 'campaign' : 'menu'}">${iconSvg('back', 16)} Back</button>
        </div>
      </div>

      ${picker}

      <section class="terminal-shell">
        <div class="terminal-bar">
          <span>${escapeHtml(mission.user)}@${escapeHtml(mission.host)} (simulated sandbox)</span>
          <span>Type "help" for commands</span>
        </div>
        <div class="terminal-output" id="terminal-output" aria-live="polite">${linesHtml}</div>
        <form data-form="terminal-submit" class="terminal-input-row" autocomplete="off">
          <span class="terminal-prompt">${escapeHtml(mission.user)}@aegis:~$</span>
          <input id="terminal-input" class="terminal-input" type="text" placeholder="Enter command (e.g. ls -a, cat access.log, submit CODE)" autocomplete="off" spellcheck="false" />
          <button type="submit" class="btn-primary" style="padding:8px 14px;">Run</button>
        </form>
        <div class="term-chips" aria-label="Quick terminal commands">
          <button type="button" class="btn-ghost-sm" data-quick-cmd="help">help</button>
          <button type="button" class="btn-ghost-sm" data-quick-cmd="ls -a">ls -a</button>
          <button type="button" class="btn-ghost-sm" data-quick-cmd="clear">clear</button>
        </div>
      </section>
      ${hintsHtml}
    </main>
  `;
}

export function renderTimeAttackScreen(state: UIState): string {
  const best = state.save.stats.timeAttackBestScore;
  if (!state.isTimeAttackActive || !state.taPuzzle) {
    const lbHtml = state.save.leaderboard
      .slice(0, 5)
      .map(
        (e, i) => `
        <div class="lb-row tabular">
          <span>${i + 1}.</span>
          <span>${escapeHtml(e.codename)}</span>
          <span class="muted">${e.solved} solved · ${e.maxCombo}x</span>
          <strong class="accent-cyan">${e.score}</strong>
        </div>`,
      )
      .join('');

    return `
      <main class="screen-wrap">
        <div class="screen-header">
          <div>
            <h1 class="screen-title">Time Attack</h1>
            <p class="screen-subtitle">Solve as many random ciphers as you can in 60 seconds. Consecutive solves boost your combo multiplier up to 4x.</p>
          </div>
          <button type="button" class="btn-ghost" data-nav="menu">${iconSvg('back', 16)} Back</button>
        </div>

        <section class="panel-highlight" style="margin-bottom:18px;">
          <div class="stat-strip-3" style="margin-top:0;">
            <div class="stat-tile">
              <span class="stat-label">Timer</span>
              <span class="stat-value accent-cyan tabular">60s</span>
            </div>
            <div class="stat-tile">
              <span class="stat-label">Best Score</span>
              <span class="stat-value accent-green tabular">${best}</span>
            </div>
            <div class="stat-tile">
              <span class="stat-label">Max Combo</span>
              <span class="stat-value accent-gold tabular">${state.save.stats.timeAttackBestCombo}x</span>
            </div>
          </div>
          <div style="text-align:center; margin-top:16px;">
            <button type="button" class="btn-primary btn-lg" data-action="start-timeattack" data-start="true">Start 60s Blitz</button>
          </div>
        </section>

        <section class="panel">
          <div class="section-kicker">Local Leaderboard (Offline)</div>
          <div class="lb-list">${lbHtml || '<p class="muted" style="margin:6px 0 0;">Finish a Time Attack run to record your first score.</p>'}</div>
        </section>
      </main>
    `;
  }

  const p = state.taPuzzle;
  const urgent = state.taTimeLeft <= 10;
  const feedbackHtml = state.taFeedback
    ? `<div class="feedback-banner feedback-${state.taFeedback.tone}" role="status">${escapeHtml(state.taFeedback.text)}</div>`
    : '';

  return `
    <main class="screen-wrap">
      <div class="ta-hud tabular">
        <div class="ta-tile ${urgent ? 'ta-urgent' : ''}">
          <span class="stat-label">Time Left</span>
          <span class="ta-tile-val" id="ta-timer-val">${state.taTimeLeft}s</span>
        </div>
        <div class="ta-tile">
          <span class="stat-label">Score</span>
          <span class="ta-tile-val accent-cyan">${state.taScore}</span>
        </div>
        <div class="ta-tile">
          <span class="stat-label">Solved</span>
          <span class="ta-tile-val accent-green">${state.taSolved}</span>
        </div>
        <div class="ta-tile">
          <span class="stat-label">Combo</span>
          <span class="ta-tile-val accent-gold">${state.taCombo}</span>
        </div>
      </div>

      <section class="panel-highlight">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:13px;">
          <span class="accent-cyan mono">${escapeHtml(p.layers.map(formatLayerSummary).join(' -> '))}</span>
          <span class="muted">${capitalize(p.difficulty)}</span>
        </div>
        <div class="ciphertext-display">${escapeHtml(p.ciphertext)}</div>

        <form data-form="ta-submit" autocomplete="off">
          <label class="field-label" for="ta-answer-input">Decoded Text</label>
          <div class="answer-row">
            <input id="ta-answer-input" class="field-input mono" type="text" placeholder="Type decoded answer and press Enter..." autocomplete="off" autocapitalize="characters" spellcheck="false" />
            <button type="submit" class="btn-primary btn-lg">Submit</button>
          </div>
        </form>

        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:14px;">
          <button type="button" class="btn-secondary" data-action="ta-hint">${iconSvg('hint', 16)} Show Hint (-3s)</button>
          <button type="button" class="btn-ghost" data-action="ta-skip">Skip</button>
          <button type="button" class="btn-ghost" data-action="ta-quit">End Run</button>
        </div>

        ${state.taHintVisible ? `<div class="hints-list"><div class="hint-item">${escapeHtml(p.hints[0])}</div></div>` : ''}
        ${feedbackHtml}
        ${state.showVirtualKeyboard ? renderVirtualKeyboardHtml('#ta-answer-input', 'alpha') : ''}
      </section>
    </main>
  `;
}

export function renderAchievements(state: UIState): string {
  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <h1 class="screen-title">Achievement Center</h1>
          <p class="screen-subtitle tabular">${state.save.achievements.length} of ${ACHIEVEMENTS.length} badges earned</p>
        </div>
        <button type="button" class="btn-ghost" data-nav="menu">${iconSvg('back', 16)} Back</button>
      </div>

      <section class="ach-grid">
        ${ACHIEVEMENTS.map((a) => {
          const unlocked = state.save.achievements.includes(a.id);
          return `
            <div class="ach-card ${unlocked ? 'unlocked' : 'locked'}">
              <div class="ach-icon">${iconSvg(a.icon, 20)}</div>
              <div>
                <strong style="display:block; font-size:1rem;">${escapeHtml(a.title)}</strong>
                <div class="muted" style="font-size:13px; margin:2px 0 6px;">${escapeHtml(a.description)}</div>
                <div class="mono tabular" style="font-size:12px;">
                  ${unlocked ? `<span class="accent-green">Unlocked</span> · ` : `Locked · `}
                  Reward: ${a.rewardCoins} coins
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </section>
    </main>
  `;
}

export function renderStats(state: UIState): string {
  const s = state.save.stats;
  const maxCipher = Math.max(1, ...Object.values(s.cipherSolvedByType));
  const accuracy = s.totalAttempts > 0 ? Math.round((s.totalSolved / s.totalAttempts) * 100) : 0;

  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <h1 class="screen-title">Player Statistics</h1>
          <p class="screen-subtitle">Detailed breakdown of every cipher, vault, terminal, and Time Attack record.</p>
        </div>
        <button type="button" class="btn-ghost" data-nav="menu">${iconSvg('back', 16)} Back</button>
      </div>

      <section class="stat-strip-4 tabular">
        <div class="stat-tile">
          <span class="stat-label">Total Solved</span>
          <span class="stat-value accent-cyan">${s.totalSolved}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Accuracy</span>
          <span class="stat-value accent-green">${accuracy}%</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Hints Used</span>
          <span class="stat-value accent-gold">${s.totalHintsUsed}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Best Streak</span>
          <span class="stat-value">${s.bestStreak}</span>
        </div>
      </section>

      <section class="panel">
        <div class="section-kicker" style="margin-bottom:14px;">Solves by Cipher Technique</div>
        <div class="bar-list tabular">
          ${CIPHER_TYPES.map((ct) => {
            const count = s.cipherSolvedByType[ct] ?? 0;
            const ratio = count / maxCipher;
            return `
              <div class="bar-row">
                <span>${CIPHER_META[ct].short}</span>
                <div class="progress-track">
                  <div class="progress-fill" style="transform:scaleX(${ratio.toFixed(3)});"></div>
                </div>
                <strong class="accent-cyan" style="text-align:right;">${count}</strong>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </main>
  `;
}

export function renderSettings(state: UIState): string {
  const cfg = state.save.settings;
  return `
    <main class="screen-wrap">
      <div class="screen-header">
        <div>
          <h1 class="screen-title">Settings</h1>
          <p class="screen-subtitle">Adjust audio, difficulty, visual effects, and touch controls. Saved automatically.</p>
        </div>
        <button type="button" class="btn-ghost" data-nav="menu">${iconSvg('back', 16)} Back</button>
      </div>

      <section class="panel settings-list">
        <div class="setting-row">
          <div>
            <strong>Agent Codename</strong>
            <div class="muted" style="font-size:13px;">Shown on your dashboard and local Time Attack leaderboard.</div>
          </div>
          <input id="setting-codename" class="field-input mono" style="max-width:220px;" type="text" maxlength="16" value="${escapeAttr(cfg.codename)}" data-setting="codename" />
        </div>

        <div class="setting-row">
          <div>
            <strong>Default Difficulty</strong>
            <div class="muted" style="font-size:13px;">Controls cipher complexity and XP/coin reward multipliers.</div>
          </div>
          <select class="field-select" style="max-width:220px;" data-setting="difficulty">
            ${(['analyst', 'agent', 'phantom'] as Difficulty[])
              .map(
                (d) =>
                  `<option value="${d}" ${cfg.difficulty === d ? 'selected' : ''}>${capitalize(d)} (${d === 'analyst' ? '1.0x' : d === 'agent' ? '1.25x' : '1.6x'})</option>`,
              )
              .join('')}
          </select>
        </div>

        <div class="setting-row">
          <div>
            <strong>Sound Effects</strong>
            <div class="muted" style="font-size:13px;">Synthesized Web Audio chimes, key clicks, and vault feedback.</div>
          </div>
          <button type="button" class="${cfg.soundEnabled ? 'btn-primary' : 'btn-secondary'}" data-action="toggle-sound">
            ${cfg.soundEnabled ? 'Sound On' : 'Sound Off'}
          </button>
        </div>

        <div class="setting-row">
          <div>
            <strong>Audio Volume</strong>
            <div class="muted tabular" style="font-size:13px;">${Math.round(cfg.volume * 100)}%</div>
          </div>
          <input type="range" min="0" max="100" value="${Math.round(cfg.volume * 100)}" style="width:200px;" data-setting="volume" />
        </div>

        <div class="setting-row">
          <div>
            <strong>Animated Digital Rain</strong>
            <div class="muted" style="font-size:13px;">Toggle the Canvas 2D matrix stream and node backdrop.</div>
          </div>
          <button type="button" class="${cfg.digitalRain ? 'btn-primary' : 'btn-secondary'}" data-action="toggle-rain">
            ${cfg.digitalRain ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div class="setting-row">
          <div>
            <strong>On-Screen Touch Keyboard</strong>
            <div class="muted" style="font-size:13px;">Auto shows on mobile screens; override anytime.</div>
          </div>
          <select class="field-select" style="max-width:220px;" data-setting="showVirtualKeyboard">
            <option value="auto" ${cfg.showVirtualKeyboard === 'auto' ? 'selected' : ''}>Auto (Mobile)</option>
            <option value="always" ${cfg.showVirtualKeyboard === 'always' ? 'selected' : ''}>Always Show</option>
            <option value="off" ${cfg.showVirtualKeyboard === 'off' ? 'selected' : ''}>Off</option>
          </select>
        </div>

        <div class="setting-row">
          <div>
            <strong>Reset Saved Progress</strong>
            <div class="muted" style="font-size:13px;">Erase local XP, coins, campaign stars, and leaderboard.</div>
          </div>
          <button type="button" class="btn-danger" data-action="open-reset-modal">Reset Progress</button>
        </div>
      </section>
    </main>
  `;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
