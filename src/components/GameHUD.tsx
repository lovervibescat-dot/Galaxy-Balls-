import React from 'react';
import { RunStats } from '../types/game';
import { Pause, Coins, Gem, Shield, Zap, Magnet, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Sparkles } from 'lucide-react';

interface GameHUDProps {
  stats: RunStats;
  hideControls?: boolean;
  totalPowerupsOwned?: number;
  onPause: () => void;
  onTriggerLeft: () => void;
  onTriggerRight: () => void;
  onTriggerJump: () => void;
  onTriggerDuck: () => void;
  onTriggerActivatePowerup: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stats,
  hideControls = false,
  totalPowerupsOwned = 0,
  onPause,
  onTriggerLeft,
  onTriggerRight,
  onTriggerJump,
  onTriggerDuck,
  onTriggerActivatePowerup,
}) => {
  const magnetMax = stats.magnetMaxDuration || 15;
  const magnetPercent = Math.max(0, Math.min(100, (stats.magnetTimer / magnetMax) * 100));

  const doubleCoinsTimer = stats.doubleCoinsTimer || 0;
  const doubleCoinsMax = stats.doubleCoinsMaxDuration || 15;
  const doubleCoinsPercent = Math.max(0, Math.min(100, (doubleCoinsTimer / doubleCoinsMax) * 100));

  const hasActivePowerups = stats.activeShield || stats.magnetTimer > 0 || doubleCoinsTimer > 0;

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-3 sm:p-6 select-none">
      {/* Top HUD Bar */}
      <div className="flex items-center justify-between w-full">
        {/* Top Left: Pause Button */}
        <button
          id="pause-game-btn"
          onClick={onPause}
          className="pointer-events-auto p-3 bg-slate-900/80 hover:bg-slate-800 text-slate-100 hover:text-purple-400 rounded-2xl border border-slate-700/80 shadow-lg shadow-purple-950/50 transition-all active:scale-90 cursor-pointer"
          title="Pause Game"
        >
          <Pause className="w-6 h-6" />
        </button>

        {/* Top Center: Current Score & Speed */}
        <div className="bg-slate-900/80 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-purple-500/30 text-center shadow-lg shadow-purple-950/40">
          <div className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">Distance Score</div>
          <div className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-300 font-sans">
            {stats.score.toLocaleString()}
          </div>
        </div>

        {/* Top Right: Coins & Diamonds Collected */}
        <div className="bg-slate-900/80 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-700/80 shadow-lg flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-yellow-400 font-bold text-sm sm:text-base">
            <Coins className="w-5 h-5" />
            <span>{stats.coinsCollected}</span>
          </div>
          <div className="flex items-center gap-1.5 text-purple-400 font-bold text-sm sm:text-base">
            <Gem className="w-5 h-5" />
            <span>{stats.diamondsCollected}</span>
          </div>
        </div>
      </div>

      {/* Top Active Powerup Status Indicators (Small, Crisp, Non-Obtrusive Chips) */}
      <div className="flex items-center gap-2 mt-2 px-1 flex-wrap pointer-events-none">
        {stats.activeShield && (
          <div className="bg-cyan-950/90 border border-cyan-500/60 text-cyan-200 px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-md shadow-cyan-950/40 backdrop-blur-md animate-pulse">
            <Shield className="w-3.5 h-3.5 text-cyan-300" />
            <span>Shield ON</span>
          </div>
        )}

        {doubleCoinsTimer > 0 && (
          <div className="bg-amber-950/90 border border-amber-500/60 text-amber-200 px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-md shadow-amber-950/40 backdrop-blur-md">
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>2x Coins: {Math.ceil(doubleCoinsTimer)}s</span>
          </div>
        )}

        {stats.magnetTimer > 0 && (
          <div className="bg-emerald-950/90 border border-emerald-500/60 text-emerald-200 px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-md shadow-emerald-950/40 backdrop-blur-md">
            <Magnet className="w-3.5 h-3.5 text-emerald-300" />
            <span>Magnet: {Math.ceil(stats.magnetTimer)}s</span>
          </div>
        )}

        {totalPowerupsOwned > 0 && !hasActivePowerups && (
          <div className="bg-purple-950/80 border border-purple-500/40 text-purple-200 px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 shadow-md backdrop-blur-md">
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>Double Tap Ball: Activate Item ({totalPowerupsOwned})</span>
          </div>
        )}
      </div>

      {/* Main Game Screen View is completely clear without blocking overlays */}
      <div className="flex-1" />

      {/* Onscreen Touch / Quick Controls Bar (Mobile & Touch Friendly) */}
      {!hideControls && (
        <div className="pointer-events-auto flex items-center justify-between w-full max-w-sm mx-auto opacity-80 hover:opacity-100 transition-opacity">
          <button
            onClick={onTriggerLeft}
            className="p-4 bg-slate-900/80 hover:bg-slate-800 text-cyan-300 rounded-2xl border border-slate-700 shadow-lg active:bg-cyan-900/50 cursor-pointer"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          <div className="flex flex-col gap-2">
            <button
              onClick={onTriggerJump}
              className="p-3 bg-slate-900/80 hover:bg-slate-800 text-purple-300 rounded-2xl border border-slate-700 shadow-lg active:bg-purple-900/50 cursor-pointer"
            >
              <ArrowUp className="w-6 h-6" />
            </button>
            <button
              onClick={onTriggerDuck}
              className="p-3 bg-slate-900/80 hover:bg-slate-800 text-purple-300 rounded-2xl border border-slate-700 shadow-lg active:bg-purple-900/50 cursor-pointer"
            >
              <ArrowDown className="w-6 h-6" />
            </button>
          </div>

          <button
            onClick={onTriggerRight}
            className="p-4 bg-slate-900/80 hover:bg-slate-800 text-cyan-300 rounded-2xl border border-slate-700 shadow-lg active:bg-cyan-900/50 cursor-pointer"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
};
