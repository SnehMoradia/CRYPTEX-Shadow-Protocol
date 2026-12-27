import type { CompletionSnapshot, Difficulty, LeaderboardEntry } from '../types';
import { escapeHtml } from './cipherHelper';
import { iconSvg, starRowHtml } from './icons';

export function renderPauseModal(): string {
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <div class="modal-card">
        <h2 id="pause-title" class="modal-title">Game Paused</h2>
        <p class="modal-subtitle">Progress is saved automatically to your browser.</p>
        <div class="modal-actions-stack">
          <button type="button" class="btn-primary btn-lg" data-action="resume">Resume</button>
          <button type="button" class="btn-secondary btn-lg" data-action="restart-active">Restart Mission</button>
          <button type="button" class="btn-ghost btn-lg" data-action="go-menu">Main Menu</button>
        </div>
      </div>
    </div>
  `;
}

export function renderCompletionModal(data: CompletionSnapshot): string {
  const achHtml =
    data.newAchievements.length > 0
      ? `<div class="modal-unlocks">
          <div class="section-kicker">Achievements Unlocked</div>
          ${data.newAchievements
            .map(
              (a) =>
                `<div class="unlock-row">${iconSvg(a.icon, 16)} <strong>${escapeHtml(a.title)}</strong> <span class="accent-green tabular">+${a.rewardCoins} coins</span></div>`,
            )
            .join('')}
        </div>`
      : '';

  const storyHtml = data.storySnippet
    ? `<p class="modal-story">${escapeHtml(data.storySnippet)}</p>`
    : '';

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="victory-title">
      <div class="modal-card modal-card-wide">
        <div class="completion-header">
          <span class="completion-kicker accent-green">${data.isCampaignFinal ? 'Case Closed · Final Mission Complete' : escapeHtml(data.modeLabel)}</span>
          <h2 id="victory-title" class="modal-title">${escapeHtml(data.missionTitle)}</h2>
          <div class="completion-stars">${starRowHtml(data.stars, 3, 28)}</div>
        </div>

        <div class="stat-strip-3">
          <div class="stat-tile">
            <span class="stat-label">Score</span>
            <span class="stat-value tabular">${data.score}</span>
          </div>
          <div class="stat-tile">
            <span class="stat-label">XP Earned</span>
            <span class="stat-value accent-cyan tabular">+${data.xpEarned}</span>
          </div>
          <div class="stat-tile">
            <span class="stat-label">Coins Earned</span>
            <span class="stat-value accent-green tabular">+${data.coinsEarned}</span>
          </div>
        </div>

        <div class="completion-meta tabular">
          <span>Time: ${data.timeSec}s</span>
          <span aria-hidden="true">·</span>
          <span>Hints: ${data.hintsUsed}</span>
          <span aria-hidden="true">·</span>
          <span>Mistakes: ${data.mistakes}</span>
          ${data.leveledUp ? `<span aria-hidden="true">·</span><span class="accent-cyan">Level ${data.newLevel} Reached</span>` : ''}
        </div>

        <div class="solution-box">
          <div class="section-kicker">Solution Explanation</div>
          <p>${escapeHtml(data.explanation)}</p>
        </div>

        ${storyHtml}
        ${achHtml}

        <div class="modal-actions-row">
          ${
            data.nextMissionNumber && data.nextMissionNumber <= 50
              ? `<button type="button" class="btn-primary btn-lg" data-action="next-mission" data-mission-num="${data.nextMissionNumber}" data-start="true">Next Mission (${data.nextMissionNumber})</button>`
              : `<button type="button" class="btn-primary btn-lg" data-action="play-again" data-start="true">Play Again</button>`
          }
          <button type="button" class="btn-secondary btn-lg" data-action="replay-mission">Replay</button>
          <button type="button" class="btn-ghost btn-lg" data-action="go-after-complete">Continue</button>
        </div>
      </div>
    </div>
  `;
}

export function renderTimeAttackResultModal(args: {
  score: number;
  solved: number;
  maxCombo: number;
  coinsEarned: number;
  xpEarned: number;
  difficulty: Difficulty;
  leaderboard: LeaderboardEntry[];
  isNewBest: boolean;
}): string {
  const rows = args.leaderboard
    .slice(0, 5)
    .map(
      (entry, i) => `
      <div class="lb-row tabular">
        <span class="lb-rank">${i + 1}.</span>
        <span class="lb-name">${escapeHtml(entry.codename)}</span>
        <span class="muted">${entry.solved} solved · ${entry.maxCombo}x</span>
        <strong class="accent-cyan">${entry.score}</strong>
      </div>`,
    )
    .join('');

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ta-result-title">
      <div class="modal-card modal-card-wide">
        <div class="completion-header">
          <span class="completion-kicker accent-cyan">${args.isNewBest ? 'New Personal Record' : 'Time Attack Complete'}</span>
          <h2 id="ta-result-title" class="modal-title tabular">${args.score} Points</h2>
        </div>

        <div class="stat-strip-3">
          <div class="stat-tile">
            <span class="stat-label">Solved</span>
            <span class="stat-value tabular">${args.solved}</span>
          </div>
          <div class="stat-tile">
            <span class="stat-label">Best Combo</span>
            <span class="stat-value accent-cyan tabular">${args.maxCombo}x</span>
          </div>
          <div class="stat-tile">
            <span class="stat-label">Rewards</span>
            <span class="stat-value accent-green tabular">+${args.coinsEarned}c</span>
          </div>
        </div>

        <div class="solution-box">
          <div class="section-kicker">Local Leaderboard (Offline)</div>
          <div class="lb-list">${rows || '<p class="muted">No runs recorded yet.</p>'}</div>
        </div>

        <div class="modal-actions-row">
          <button type="button" class="btn-primary btn-lg" data-action="restart-timeattack" data-start="true">Play Again</button>
          <button type="button" class="btn-secondary btn-lg" data-action="go-menu">Main Menu</button>
        </div>
      </div>
    </div>
  `;
}

export function renderConfirmResetModal(): string {
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reset-title">
      <div class="modal-card">
        <h2 id="reset-title" class="modal-title">Reset All Progress?</h2>
        <p class="modal-subtitle">This permanently clears your saved XP, coins, 50-mission campaign progress, achievements, and local leaderboard.</p>
        <div class="modal-actions-row">
          <button type="button" class="btn-danger btn-lg" data-action="confirm-reset">Reset Progress</button>
          <button type="button" class="btn-secondary btn-lg" data-action="cancel-modal">Cancel</button>
        </div>
      </div>
    </div>
  `;
}
