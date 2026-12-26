// Discovery & calibration toast feed, context interaction prompt, and Field Codex modal.
import { LANDMARK_CATALOG } from '../world/archipelago-terrain-heightfield.js';
import { SIDE_CONTRACTS } from '../quests/expedition-tasks-and-contracts.js';

export class FieldCodexAndToastFeed {
  constructor() {
    this.toastEl = document.getElementById('discovery-toast');
    this.toastKicker = document.getElementById('toast-kicker');
    this.toastTitle = document.getElementById('toast-title');
    this.toastSub = document.getElementById('toast-sub');
    this.promptEl = document.getElementById('interaction-prompt');
    this.promptKey = document.getElementById('prompt-key');
    this.promptText = document.getElementById('prompt-text');

    this.codexOverlay = document.getElementById('codex-overlay');
    this.codexContracts = document.getElementById('codex-contracts-list');
    this.codexLandmarks = document.getElementById('codex-landmarks-list');
    this.btnCloseCodex = document.getElementById('btn-close-codex');
    this.codexOpen = false;
    this.toastTimer = 0;

    this.btnCloseCodex.addEventListener('click', () => this.setCodexOpen(false));
  }

  showToast(kicker, title, subtitle, duration = 4.2) {
    this.toastKicker.textContent = kicker;
    this.toastTitle.textContent = title;
    this.toastSub.textContent = subtitle;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = duration;
  }

  setInteractionPrompt(key, text) {
    if (!text) {
      this.promptEl.classList.add('hidden');
      return;
    }
    this.promptKey.textContent = key;
    this.promptText.textContent = text;
    this.promptEl.classList.remove('hidden');
  }

  setCodexOpen(flag, questState = null) {
    this.codexOpen = flag;
    this.codexOverlay.classList.toggle('hidden', !flag);
    if (flag && questState) {
      this.renderCodex(questState);
    }
  }

  renderCodex(questState) {
    const lockHtml = questState.tideLocks.map((lm) => {
      const done = questState.calibratedLocks.has(lm.id);
      return `<div class="codex-entry">
        <div class="codex-entry-top">
          <span>${lm.taskTitle}</span>
          <span style="color:${done ? '#6ee7a8' : '#ffe09e'}">${done ? 'CALIBRATED' : 'ACTIVE'}</span>
        </div>
        <p>${lm.taskSummary}</p>
      </div>`;
    }).join('');

    const contractHtml = SIDE_CONTRACTS.map((c) => {
      const done = questState.completedContracts.has(c.id);
      return `<div class="codex-entry">
        <div class="codex-entry-top">
          <span>${c.title} (${c.giver})</span>
          <span style="color:${done ? '#6ee7a8' : '#7cfcf0'}">${done ? 'DELIVERED' : 'CONTRACT'}</span>
        </div>
        <p>${c.summary} — Reward: ${c.reward}</p>
      </div>`;
    }).join('');
    this.codexContracts.innerHTML = lockHtml + contractHtml;

    this.codexLandmarks.innerHTML = LANDMARK_CATALOG.map((lm) => {
      const seen = questState.discoveredLandmarks.has(lm.id);
      return `<div class="codex-entry">
        <div class="codex-entry-top">
          <span>${lm.name}</span>
          <span style="color:${seen ? '#6ee7a8' : '#9bb3c0'}">${seen ? lm.biome.toUpperCase() : 'UNCHARTED'}</span>
        </div>
        <p>${lm.lore}</p>
      </div>`;
    }).join('');
  }

  update(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add('hidden');
      }
    }
  }
}
