import { SaveData } from '../types/game';
import { BALL_CHARACTERS } from '../data/balls';

const STORAGE_KEY = 'galaxy_balls_save_v1';

export const DEFAULT_SAVE_DATA: SaveData = {
  profile: {
    displayName: 'Space Traveler',
    avatarId: 'avatar_astronaut',
  },
  settings: {
    sfxVolume: 0.8,
    bgmVolume: 0.6,
    sensitivity: 1.0,
    muted: false,
    hideControls: false,
  },
  coins: 5000, // Starter bonus coins for shop
  diamonds: 15,  // Starter bonus diamonds for shop
  highScore: 0,
  selectedBallId: 'plasma_starter',
  unlockedBallIds: ['plasma_starter'],
  powerups: {
    startingShields: 2,
    coinDoublers: 1,
    magnetBoosters: 1,
  },
  highScores: [],
  stats: {
    totalRuns: 0,
    totalDistance: 0,
    totalCoins: 0,
    totalDiamonds: 0,
  },
};

export class SaveManager {
  static loadSave(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_SAVE_DATA;
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE_DATA,
        ...parsed,
        profile: { ...DEFAULT_SAVE_DATA.profile, ...parsed.profile },
        settings: { ...DEFAULT_SAVE_DATA.settings, ...parsed.settings },
        powerups: { ...DEFAULT_SAVE_DATA.powerups, ...parsed.powerups },
        stats: { ...DEFAULT_SAVE_DATA.stats, ...parsed.stats },
      };
    } catch (err) {
      console.warn('Failed to load save data, using default:', err);
      return DEFAULT_SAVE_DATA;
    }
  }

  static save(data: SaveData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to save data:', err);
    }
  }

  static reset(): SaveData {
    localStorage.removeItem(STORAGE_KEY);
    return DEFAULT_SAVE_DATA;
  }
}
