import React from 'react';
import { soundManager } from '../services/audio';
import { X, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Coins, Gem, Shield, Zap } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-purple-500/30 rounded-3xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl shadow-purple-950/90 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-300 uppercase">
            HOW TO PLAY
          </h2>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-200 text-sm">
          {/* Controls */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 mb-3">
              Movement Controls
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <div className="p-2 bg-purple-900/40 rounded-xl text-purple-300 border border-purple-500/30">
                  <ArrowLeft className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs text-white">SWIPE LEFT / A</div>
                  <div className="text-[11px] text-slate-400">Move Left Lane</div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <div className="p-2 bg-purple-900/40 rounded-xl text-purple-300 border border-purple-500/30">
                  <ArrowRight className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs text-white">SWIPE RIGHT / D</div>
                  <div className="text-[11px] text-slate-400">Move Right Lane</div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <div className="p-2 bg-cyan-900/40 rounded-xl text-cyan-300 border border-cyan-500/30">
                  <ArrowUp className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs text-white">SWIPE UP / W</div>
                  <div className="text-[11px] text-slate-400">Jump High</div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <div className="p-2 bg-cyan-900/40 rounded-xl text-cyan-300 border border-cyan-500/30">
                  <ArrowDown className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs text-white">SWIPE DOWN / S</div>
                  <div className="text-[11px] text-slate-400">Duck / Slide</div>
                </div>
              </div>
            </div>
          </div>

          {/* Pickups */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 mb-3">
              Collectibles & Powerups
            </h3>

            <div className="space-y-2.5">
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <Coins className="w-5 h-5 text-yellow-400 shrink-0" />
                <div>
                  <div className="font-bold text-xs text-yellow-300">Space Coins</div>
                  <div className="text-[11px] text-slate-400">Grants 1 Point & 1 Coin for shop purchases.</div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <Gem className="w-5 h-5 text-purple-400 shrink-0" />
                <div>
                  <div className="font-bold text-xs text-purple-300">Cosmic Diamonds</div>
                  <div className="text-[11px] text-slate-400">Rare crystal! Grants 5 Points & 1 Diamond.</div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <Shield className="w-5 h-5 text-cyan-400 shrink-0" />
                <div>
                  <div className="font-bold text-xs text-cyan-300">Plasma Shield</div>
                  <div className="text-[11px] text-slate-400">Protects your ball against 1 fatal obstacle crash!</div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center gap-3">
                <Zap className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold text-xs text-emerald-300">Coin Magnet</div>
                  <div className="text-[11px] text-slate-400">Pulls all nearby coins into your ball automatically!</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
