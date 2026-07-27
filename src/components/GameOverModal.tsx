import React, { useEffect } from 'react';
import { RunStats } from '../types/game';
import { soundManager } from '../services/audio';
import confetti from 'canvas-confetti';
import { Trophy, Coins, Gem, RotateCcw, Home, Sparkles, Share2 } from 'lucide-react';

interface GameOverModalProps {
  stats: RunStats;
  highScore: number;
  onPlayAgain: () => void;
  onReturnToMenu: () => void;
  onOpenFeedback?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  highScore,
  onPlayAgain,
  onReturnToMenu,
  onOpenFeedback,
}) => {
  const isNewHighScore = stats.isNewHighScore || stats.score > highScore;

  useEffect(() => {
    if (isNewHighScore) {
      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#a855f7', '#38bdf8', '#f59e0b', '#ec4899', '#10b981'],
        });
      } catch {}
    }
  }, [isNewHighScore]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-lg flex items-center justify-center p-4 select-none animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-purple-500/40 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center shadow-2xl shadow-purple-950/90 relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute -top-16 -left-16 w-40 h-40 bg-purple-600/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-40 h-40 bg-cyan-600/30 rounded-full blur-3xl pointer-events-none" />

        {/* High Score Celebration or Game Over Title */}
        {isNewHighScore ? (
          <div className="mb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>NEW HIGH SCORE!</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 uppercase tracking-wide">
              CONGRATULATIONS!
            </h2>
          </div>
        ) : (
          <h2 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 uppercase tracking-wide mb-2">
            MISSION COMPLETE
          </h2>
        )}

        <p className="text-xs text-slate-400 mb-6">
          {isNewHighScore
            ? 'Outstanding run! You shattered your galactic record!'
            : 'Great run! Keep upgrading your balls to reach new solar systems!'}
        </p>

        {/* Run Statistics Summary */}
        <div className="grid grid-cols-3 gap-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800 mb-6">
          <div className="flex flex-col items-center">
            <Trophy className="w-5 h-5 text-amber-400 mb-1" />
            <span className="text-[10px] text-slate-400 uppercase">Score</span>
            <span className="text-base sm:text-lg font-black text-white">
              {stats.score.toLocaleString()}
            </span>
          </div>

          <div className="flex flex-col items-center border-x border-slate-800 px-2">
            <Coins className="w-5 h-5 text-yellow-400 mb-1" />
            <span className="text-[10px] text-slate-400 uppercase">Coins</span>
            <span className="text-base sm:text-lg font-black text-yellow-300">
              +{stats.coinsCollected}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <Gem className="w-5 h-5 text-purple-400 mb-1" />
            <span className="text-[10px] text-slate-400 uppercase">Diamonds</span>
            <span className="text-base sm:text-lg font-black text-purple-300">
              +{stats.diamondsCollected}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5">
          <button
            id="play-again-btn"
            onClick={() => {
              soundManager.playClick();
              onPlayAgain();
            }}
            className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white font-black text-lg rounded-2xl shadow-lg shadow-purple-900/50 transition-all active:scale-95 flex items-center justify-center gap-2 uppercase tracking-wider"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Play Again</span>
          </button>

          {onOpenFeedback && (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenFeedback();
              }}
              className="w-full py-3 px-6 bg-purple-950/80 hover:bg-purple-900 text-purple-200 font-bold rounded-2xl border border-purple-500/50 transition-all active:scale-95 flex items-center justify-center gap-2 text-xs"
            >
              <Share2 className="w-4 h-4 text-cyan-300" />
              <span>Share Score & Send Feedback</span>
            </button>
          )}

          <button
            id="gameover-return-menu-btn"
            onClick={() => {
              soundManager.playClick();
              onReturnToMenu();
            }}
            className="w-full py-3.5 px-6 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-2xl border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5 text-cyan-400" />
            <span>Return to Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
