import React, { useEffect, useRef } from 'react';
import { SaveData, BallCharacter } from '../types/game';
import { BALL_CHARACTERS } from '../data/balls';
import { soundManager } from '../services/audio';
import { Play, Settings, ShoppingBag, HelpCircle, Trophy, Coins, Gem, Sparkles, Mail, Share2 } from 'lucide-react';

interface MainMenuProps {
  saveData: SaveData;
  onPlay: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
  onOpenFeedback: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  onPlay,
  onOpenShop,
  onOpenSettings,
  onOpenHowToPlay,
  onOpenFeedback,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Selected Ball Configuration
  const selectedBall =
    BALL_CHARACTERS.find((b) => b.id === saveData.selectedBallId) || BALL_CHARACTERS[0];

  // Background Twinkling Stars & Shooting Stars Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Stars (Simple, elegant, clean space twinkling)
    const starColors = ['#ffffff', '#bae6fd', '#e9d5ff', '#fef08a'];
    const stars = Array.from({ length: 200 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.8 + 0.6,
      alpha: Math.random() * 0.7 + 0.2,
      twinkle: Math.random() * 0.02 + 0.005,
      color: starColors[Math.floor(Math.random() * starColors.length)],
    }));

    // Random Shooting Stars
    const shootingStars: Array<{
      x: number;
      y: number;
      length: number;
      speed: number;
      angle: number;
      alpha: number;
      life: number;
    }> = [];

    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Clean deep space background
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#020617');
      grad.addColorStop(0.5, '#0f172a');
      grad.addColorStop(1, '#030712');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Stars twinkling cleanly
      stars.forEach((s) => {
        s.alpha += (Math.random() - 0.5) * s.twinkle;
        s.alpha = Math.max(0.2, Math.min(0.9, s.alpha));

        ctx.fillStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      // Spawn Shooting Stars
      if (Math.random() < 0.03 && shootingStars.length < 4) {
        shootingStars.push({
          x: Math.random() * width,
          y: Math.random() * (height * 0.6),
          length: Math.random() * 110 + 50,
          speed: Math.random() * 800 + 600,
          angle: Math.PI / 4 + (Math.random() - 0.5) * 0.2,
          alpha: 1.0,
          life: 0,
        });
      }

      // Draw Shooting Stars
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        ss.life += dt;
        ss.x += Math.cos(ss.angle) * ss.speed * dt;
        ss.y += Math.sin(ss.angle) * ss.speed * dt;
        ss.alpha = Math.max(0, 1 - ss.life / 0.8);

        ctx.strokeStyle = `rgba(192, 132, 252, ${ss.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(
          ss.x - Math.cos(ss.angle) * ss.length,
          ss.y - Math.sin(ss.angle) * ss.length
        );
        ctx.stroke();

        if (ss.life >= 0.8) {
          shootingStars.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden flex flex-col justify-between select-none">
      {/* Background Starfield Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Top Header Bar */}
      <header className="relative z-10 p-4 sm:p-6 flex items-center justify-between gap-2 max-w-6xl mx-auto w-full">
        {/* Top Left: How To Play Button */}
        <button
          id="how-to-play-btn"
          onClick={() => {
            soundManager.playClick();
            onOpenHowToPlay();
          }}
          className="p-2.5 sm:p-3 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-cyan-400 rounded-2xl border border-slate-700/60 shadow-lg transition-all active:scale-95 flex items-center gap-2 text-xs sm:text-sm font-semibold backdrop-blur-md"
          title="How to Play"
        >
          <HelpCircle className="w-5 h-5 text-cyan-400" />
          <span className="hidden sm:inline">How to Play</span>
        </button>

        {/* Top Middle: Compact Centered Score Board */}
        <div className="bg-slate-900/90 backdrop-blur-md border border-purple-500/30 rounded-2xl px-3 sm:px-5 py-2 sm:py-2.5 shadow-lg shadow-purple-950/50 flex items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-1.5 sm:gap-2 text-amber-400 font-bold text-xs sm:text-sm">
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">High Score:</span>
              <span className="text-xs sm:text-sm text-amber-300 font-extrabold">
                {saveData.highScore.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="h-5 w-[1px] bg-slate-700/80" />

          <div className="flex items-center gap-2.5 sm:gap-4">
            <div className="flex items-center gap-1 text-yellow-400 text-xs sm:text-sm font-bold" title="Coins">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-400 shrink-0" />
              <span>{saveData.coins.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1 text-purple-400 text-xs sm:text-sm font-bold" title="Diamonds">
              <Gem className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-400 shrink-0" />
              <span>{saveData.diamonds.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Top Right: Settings Button */}
        <button
          id="settings-menu-btn"
          onClick={() => {
            soundManager.playClick();
            onOpenSettings();
          }}
          className="p-2.5 sm:p-3 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-purple-400 rounded-2xl border border-slate-700/60 shadow-lg transition-all active:scale-95 flex items-center gap-2 text-xs sm:text-sm font-semibold backdrop-blur-md"
          title="Settings"
        >
          <Settings className="w-5 h-5 text-purple-400" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </header>

      {/* Main Center Section: Title & Neon Play Button floating over crystal clear starfield */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 py-6 sm:py-8 my-auto space-y-8">
        {/* Game Title GALAXY BALLS */}
        <div className="relative">
          <div className="absolute -inset-6 bg-gradient-to-r from-purple-600 via-indigo-500 to-cyan-500 rounded-full blur-3xl opacity-50 animate-pulse" />
          <h1 className="relative text-5xl sm:text-7xl md:text-8xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-purple-400 to-pink-400 drop-shadow-[0_0_35px_rgba(168,85,247,0.9)] font-sans uppercase">
            GALAXY BALLS
          </h1>
          <p className="mt-2 text-xs sm:text-sm tracking-widest text-cyan-300/90 font-mono uppercase drop-shadow">
            Endless Galactic 3D Runner
          </p>
        </div>

        {/* Start Button with Neon Purple and Blue Lights with "Play" written on it */}
        <button
          id="play-game-button"
          onClick={() => {
            soundManager.playClick();
            onPlay();
          }}
          className="group relative px-12 sm:px-18 py-5 sm:py-6 rounded-3xl font-black text-2xl sm:text-4xl tracking-wider text-white uppercase transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-[0_0_50px_rgba(168,85,247,0.8)] hover:shadow-[0_0_70px_rgba(56,189,248,1)] overflow-hidden cursor-pointer"
        >
          {/* Neon Purple & Blue Light Glow Borders */}
          <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 rounded-3xl p-[3px]">
            <div className="w-full h-full bg-slate-950/80 rounded-[21px] group-hover:bg-transparent transition-colors duration-300" />
          </div>

          <div className="relative z-10 flex items-center gap-3.5 text-cyan-300 group-hover:text-white transition-colors">
            <Play className="w-9 h-9 fill-current text-purple-400 group-hover:text-cyan-300 transition-colors" />
            <span>PLAY</span>
          </div>
        </button>

        {/* User Profile Tag */}
        <div className="flex items-center gap-2 bg-slate-900/70 backdrop-blur-md px-4 py-2 rounded-full border border-purple-500/30 text-xs text-slate-200 shadow-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>Captain: <strong className="text-cyan-300">{saveData.profile.displayName}</strong></span>
        </div>
      </main>

      {/* Bottom Footer: Clean Shop Access */}
      <footer className="relative z-10 p-4 sm:p-6 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm border-t border-purple-500/20 max-w-xl mx-auto w-full rounded-t-3xl sm:rounded-t-[32px] mt-auto">
        <button
          id="open-ball-shop-btn"
          onClick={() => {
            soundManager.playClick();
            onOpenShop();
          }}
          className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black rounded-2xl shadow-xl shadow-purple-900/50 hover:shadow-purple-500/50 transition-all active:scale-95 flex items-center justify-center gap-2.5 text-base cursor-pointer tracking-wide uppercase"
        >
          <ShoppingBag className="w-5 h-5 text-cyan-300" />
          <span>Ball Shop & Power-ups</span>
          <Sparkles className="w-4 h-4 text-yellow-300" />
        </button>
      </footer>
    </div>
  );
};
