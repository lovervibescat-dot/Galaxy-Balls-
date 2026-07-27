import React, { useState, useEffect } from 'react';
import { SaveData, RunStats } from '../types/game';
import { soundManager } from '../services/audio';
import { RefreshCw, Coins, Gem, X, AlertOctagon, HeartHandshake } from 'lucide-react';

interface RespawnModalProps {
  stats: RunStats;
  saveData: SaveData;
  reviveCount: number; // 0 for 1st revive, 1 for 2nd revive, 2+ for none
  onReviveWithCoins: (costCoins: number) => void;
  onReviveWithDiamonds: (costDiamonds: number) => void;
  onSkip: () => void;
}

export const RespawnModal: React.FC<RespawnModalProps> = ({
  stats,
  saveData,
  reviveCount,
  onReviveWithCoins,
  onReviveWithDiamonds,
  onSkip,
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(10);

  // Determine revive costs based on reviveCount
  // 1st revive: 5 Diamonds or 5,000 Coins
  // 2nd revive: 10 Diamonds or 100,000 Coins
  const costDiamonds = reviveCount === 0 ? 5 : 10;
  const costCoins = reviveCount === 0 ? 5000 : 100000;

  const canAffordCoins = saveData.coins >= costCoins;
  const canAffordDiamonds = saveData.diamonds >= costDiamonds;

  // 10-Second Countdown Timer
  useEffect(() => {
    if (timeLeft <= 0) {
      onSkip();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, onSkip]);

  const handlePayCoins = () => {
    if (!canAffordCoins) return;
    soundManager.playPowerup();
    onReviveWithCoins(costCoins);
  };

  const handlePayDiamonds = () => {
    if (!canAffordDiamonds) return;
    soundManager.playPowerup();
    onReviveWithDiamonds(costDiamonds);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 select-none animate-in fade-in duration-200">
      <div className="bg-slate-900 border-2 border-red-500/50 rounded-2xl max-w-sm w-full p-4 sm:p-5 text-center shadow-2xl shadow-red-950/90 flex flex-col items-center relative overflow-hidden">
        {/* Pulsing Alert Top Bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-yellow-400 to-red-500 animate-pulse" />

        {/* Compact Header: Icon + Title inline */}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-500/60 text-red-400 flex items-center justify-center shadow-md shrink-0">
            <AlertOctagon className="w-5 h-5" />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-amber-300 to-red-400 uppercase tracking-wider leading-tight">
              EMERGENCY RESPAWN
            </h2>
            <p className="text-[10px] text-slate-300">
              Activate revive shield before timer expires!
            </p>
          </div>
        </div>

        {/* Compact Countdown Circle */}
        <div className="relative my-2 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full border-2 border-slate-800 flex flex-col items-center justify-center bg-slate-950 shadow-inner">
            <span className="text-2xl font-black text-yellow-400 font-mono leading-none">
              {timeLeft}
            </span>
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">
              SEC
            </span>
          </div>

          {/* Glowing Animated Ring */}
          <div
            className="absolute inset-0 rounded-full border-2 border-amber-400 border-t-transparent animate-spin"
            style={{ animationDuration: '3s' }}
          />
        </div>

        {/* Current Run Info */}
        <div className="w-full bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 my-2.5 flex justify-around text-xs">
          <div>
            <span className="text-slate-400 block uppercase font-semibold text-[9px]">Score</span>
            <span className="font-mono font-bold text-slate-100 text-xs">{stats.score.toLocaleString()}</span>
          </div>
          <div className="w-[1px] bg-slate-800" />
          <div>
            <span className="text-slate-400 block uppercase font-semibold text-[9px]">Distance</span>
            <span className="font-mono font-bold text-cyan-300 text-xs">{stats.distance}m</span>
          </div>
          <div className="w-[1px] bg-slate-800" />
          <div>
            <span className="text-slate-400 block uppercase font-semibold text-[9px]">Attempt</span>
            <span className="font-mono font-bold text-purple-300 text-xs">#{reviveCount + 1}/2</span>
          </div>
        </div>

        {/* Revive Options or Max Revives Reached */}
        <div className="w-full space-y-2 mt-1">
          {reviveCount >= 2 ? (
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-slate-400 text-[11px] font-bold uppercase">
              Maximum Revives Used!
            </div>
          ) : (
            <>
              {/* Pay with Coins Button */}
              <button
                onClick={handlePayCoins}
                disabled={!canAffordCoins}
                className={`w-full py-2.5 px-3 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-between transition-all shadow-md ${
                  canAffordCoins
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-amber-950/60 active:scale-95 cursor-pointer'
                    : 'bg-slate-950 text-slate-500 border border-slate-800 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-yellow-400 sm:text-slate-950" />
                  <span>
                    {reviveCount === 0 ? '1st' : '2nd'} ({costCoins.toLocaleString()} 🪙)
                  </span>
                </div>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-900/20">
                  {canAffordCoins ? 'PAY & RESPAWN' : 'NEED COINS'}
                </span>
              </button>

              {/* Pay with Diamonds Button */}
              <button
                onClick={handlePayDiamonds}
                disabled={!canAffordDiamonds}
                className={`w-full py-2.5 px-3 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-between transition-all shadow-md ${
                  canAffordDiamonds
                    ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-950/60 active:scale-95 cursor-pointer'
                    : 'bg-slate-950 text-slate-500 border border-slate-800 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Gem className="w-4 h-4 text-purple-300" />
                  <span>
                    {reviveCount === 0 ? '1st' : '2nd'} ({costDiamonds} 💎)
                  </span>
                </div>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-950/40">
                  {canAffordDiamonds ? 'PAY & RESPAWN' : 'NEED DIAMONDS'}
                </span>
              </button>
            </>
          )}

          {/* Give Up / Skip Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              onSkip();
            }}
            className="w-full py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 font-bold text-[11px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
          >
            End Game & View Score
          </button>
        </div>
      </div>
    </div>
  );
};
