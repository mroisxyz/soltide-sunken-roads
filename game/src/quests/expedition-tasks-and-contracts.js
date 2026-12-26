// Main Expedition Tide-Lock calibration tasks (5 monumental locks) and 4 timed
// tidal-window NPC courier & salvage contracts with route-risk bonuses.
import { LANDMARK_CATALOG } from '../world/archipelago-terrain-heightfield.js';

export const SIDE_CONTRACTS = [
  {
    id: 'contract_oren_chart',
    giver: 'Harbor Master Talia',
    title: 'Low-Tide Chart Dispatch',
    fromLandmark: 'sundial_spire',
    toLandmark: 'bellkeeper_lighthouse',
    summary: 'Carry the fresh soundings ledger across the Oren Sunken Aqueduct to Bellkeeper\'s Lighthouse.',
    reward: 'Tide-Chart Mastery + Sail Trim',
  },
  {
    id: 'contract_vela_spice',
    giver: 'Miller Orin',
    title: 'Highland Salt-Lens Delivery',
    fromLandmark: 'vela_terraces',
    toLandmark: 'salt_amphitheater',
    summary: 'Bring optical salt-crystals from Vela Windmills down to the Glass-Salt Resonance Ring.',
    reward: 'Glider Updraft Efficiency',
  },
  {
    id: 'contract_shoals_bell',
    giver: 'Salvager Kael',
    title: 'Shipbreaker Bronze Valve',
    fromLandmark: 'shipbreaker_shoals',
    toLandmark: 'cinder_observatory',
    summary: 'Recover a sunken bronze pressure valve from the tidal shoals and deliver it to Cinder Observatory.',
    reward: 'Skimmer Hydro-Surge Boost',
  },
  {
    id: 'contract_canyon_chime',
    giver: 'Wind-Singer Mira',
    title: 'Windharp Tuning Fork',
    fromLandmark: 'windharp_canyon',
    toLandmark: 'astral_gate',
    summary: 'Carry the harmonic tuning fork from Windharp Canyon up to The Astral Gate Summit.',
    reward: 'Archipelago Cartographer Seal',
  },
];

export class ExpeditionTasksAndContracts {
  constructor() {
    this.calibratedLocks = new Set(['oren_aqueduct']); // Start with 1 calibrated or fresh? Set cleanly in reset/shots!
    this.discoveredLandmarks = new Set(['sundial_spire', 'oren_aqueduct']);
    this.completedContracts = new Set();
    this.activeContractId = 'contract_oren_chart';
    this.tideLocks = LANDMARK_CATALOG.filter((l) => l.isTideLock);
    this.activeLockId = 'bellkeeper_lighthouse';
  }

  resetForNewPlay() {
    this.calibratedLocks = new Set();
    this.discoveredLandmarks = new Set(['sundial_spire']);
    this.completedContracts = new Set();
    this.activeContractId = 'contract_oren_chart';
    this.activeLockId = 'oren_aqueduct';
  }

  applyShowcaseProgress(calibratedIds, discoveredIds, completedContractIds, activeLockId) {
    this.calibratedLocks = new Set(calibratedIds);
    this.discoveredLandmarks = new Set(discoveredIds);
    this.completedContracts = new Set(completedContractIds);
    this.activeLockId = activeLockId;
  }

  getActiveTask() {
    const lock = this.tideLocks.find((l) => l.id === this.activeLockId && !this.calibratedLocks.has(l.id))
      ?? this.tideLocks.find((l) => !this.calibratedLocks.has(l.id));

    if (lock) {
      this.activeLockId = lock.id;
      return {
        kind: 'MAIN EXPEDITION',
        landmarkId: lock.id,
        title: lock.taskTitle,
        detail: lock.taskSummary,
        progressText: `${this.calibratedLocks.size} / ${this.tideLocks.length} TIDE-LOCKS`,
      };
    }

    return {
      kind: 'SUMMIT FINALE',
      landmarkId: 'astral_gate',
      title: 'Ascend The Astral Gate Summit',
      detail: 'All 5 Tide-Locks resonate with the Spire. Reach the North Crown Peak to complete the Atlas!',
      progressText: `${this.tideLocks.length} / ${this.tideLocks.length} TIDE-LOCKS`,
    };
  }

  tryCalibrateNear(playerPos, landmarksApi, particles, audio, onToast) {
    for (const lm of this.tideLocks) {
      if (this.calibratedLocks.has(lm.id)) continue;
      const d = Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z);
      if (d < 22) {
        this.calibratedLocks.add(lm.id);
        this.discoveredLandmarks.add(lm.id);
        landmarksApi.setTideLockCalibrated(lm.id, true);
        particles.emitBurst(lm.x, lm.baseElevation + 3.5, lm.z, 'spark', 28);
        audio.playCalibrationChord();

        // Also complete matching delivery contract if destination matches
        for (const c of SIDE_CONTRACTS) {
          if (c.toLandmark === lm.id && !this.completedContracts.has(c.id)) {
            this.completedContracts.add(c.id);
          }
        }

        const next = this.getActiveTask();
        onToast(
          'TIDE-LOCK CALIBRATED',
          lm.name,
          `Resonance beam linked to Tideclock Spire (${this.calibratedLocks.size}/${this.tideLocks.length}). Next: ${next.title}`,
        );
        return { calibrated: true, nextLandmarkId: next.landmarkId };
      }
    }
    return { calibrated: false };
  }

  getNearbyCalibratableLandmark(playerPos) {
    for (const lm of this.tideLocks) {
      if (this.calibratedLocks.has(lm.id)) continue;
      if (Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z) < 22) {
        return lm;
      }
    }
    return null;
  }
}
