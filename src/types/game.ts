/**
 * Galaxy Balls - Comprehensive Game Types
 */

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'cosmic';

export interface UserProfile {
  displayName: string;
  avatarId: string;
  customAvatarUrl?: string;
}

export interface GameSettings {
  sfxVolume: number; // 0 to 1
  bgmVolume: number; // 0 to 1
  sensitivity: number; // 0.5 to 2.0
  muted: boolean;
  hideControls?: boolean; // toggle to hide onscreen arrow buttons
}

export interface BallCharacter {
  id: string;
  name: string;
  rarity: Rarity;
  priceCoins: number;
  priceDiamonds: number;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  trailParticle: 'dust' | 'spark' | 'ring' | 'star' | 'laser';
  description: string;
  unlocked: boolean;
  speedBonus?: number;
  magnetBonus?: number;
}

export interface HighScoreRecord {
  id: string;
  date: string;
  score: number;
  distance: number;
  coins: number;
  diamonds: number;
  ballName: string;
}

export interface PowerupInventory {
  startingShields: number;
  coinDoublers: number;
  magnetBoosters: number;
}

export interface SaveData {
  profile: UserProfile;
  settings: GameSettings;
  coins: number;
  diamonds: number;
  highScore: number;
  selectedBallId: string;
  unlockedBallIds: string[];
  powerups: PowerupInventory;
  highScores: HighScoreRecord[];
  stats: {
    totalRuns: number;
    totalDistance: number;
    totalCoins: number;
    totalDiamonds: number;
  };
}

export type GameView = 'main_menu' | 'playing' | 'paused' | 'game_over' | 'shop' | 'settings' | 'how_to_play' | 'feedback';

export interface RunStats {
  score: number;
  distance: number;
  coinsCollected: number;
  diamondsCollected: number;
  isNewHighScore: boolean;
  speed: number;
  activeShield: boolean;
  magnetTimer: number;
  magnetMaxDuration?: number;
  doubleCoinsTimer?: number;
  doubleCoinsMaxDuration?: number;
  multiplier: number;
}

export interface ActivePowerup {
  type: 'shield' | 'magnet' | 'double_coins';
  duration: number; // remaining seconds
  maxDuration: number;
}
