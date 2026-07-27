import React from 'react';
import { soundManager } from '../services/audio';
import { Play, RotateCcw, Home } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onStartOver: () => void;
  onReturnToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onStartOver,
  onReturnToMenu,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-purple-500/30 rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl shadow-purple-950/80 relative overflow-hidden">
        {/* Glow background accent */}
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-purple-600/30 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-cyan-600/30 rounded-full blur-2xl pointer-events-none" />

        <h2 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 uppercase tracking-wider mb-2">
          GAME PAUSED
        </h2>
        <p className="text-xs text-slate-400 mb-6">Take a breather, Space Runner!</p>

        <div className="flex flex-col gap-3">
          {/* Resume Button */}
          <button
            id="resume-btn"
            onClick={() => {
              soundManager.playClick();
              onResume();
            }}
            className="w-full py-3.5 px-6 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-2xl shadow-lg shadow-cyan-950/50 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5 fill-current text-white" />
            <span>Resume</span>
          </button>

          {/* Start Over Button */}
          <button
            id="start-over-btn"
            onClick={() => {
              soundManager.playClick();
              onStartOver();
            }}
            className="w-full py-3.5 px-6 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold rounded-2xl border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5 text-purple-400" />
            <span>Start Over</span>
          </button>

          {/* Return to Menu Button */}
          <button
            id="return-to-menu-btn"
            onClick={() => {
              soundManager.playClick();
              onReturnToMenu();
            }}
            className="w-full py-3.5 px-6 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-bold rounded-2xl border border-slate-800 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5 text-pink-400" />
            <span>Return to Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
