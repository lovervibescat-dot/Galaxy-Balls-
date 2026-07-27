import React, { useState, useEffect, useRef } from 'react';
import { SaveData, BallCharacter } from '../types/game';
import { BALL_CHARACTERS } from '../data/balls';
import { soundManager } from '../services/audio';
import { X, Check, Lock, Coins, Gem, ArrowRightLeft, Sparkles, ShoppingBag, Shield, Zap, Magnet } from 'lucide-react';

interface ShopModalProps {
  saveData: SaveData;
  onUpdateSave: (newSave: SaveData) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  saveData,
  onUpdateSave,
  onClose,
}) => {
  const [selectedBallId, setSelectedBallId] = useState<string>(saveData.selectedBallId);
  const [activeTab, setActiveTab] = useState<'shop' | 'powerups' | 'exchange'>('shop');
  const [exchangeDirection, setExchangeDirection] = useState<'dia_to_coins' | 'coins_to_dia'>('dia_to_coins');
  const [exchangeAmount, setExchangeAmount] = useState<number>(1);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync state if saveData selectedBallId changes externally
  useEffect(() => {
    setSelectedBallId(saveData.selectedBallId);
  }, [saveData.selectedBallId]);

  const powerupItems = [
    {
      key: 'startingShields' as const,
      name: 'Starter Energy Shield',
      icon: <Shield className="w-8 h-8 text-cyan-400" />,
      desc: 'Starts run with an active protective energy shield absorbing your first crash!',
      priceCoins: 500,
      priceDiamonds: 2,
      owned: saveData.powerups?.startingShields || 0,
      color: 'from-cyan-950 to-blue-950 border-cyan-500/40 text-cyan-300',
    },
    {
      key: 'coinDoublers' as const,
      name: '2x Coin Multiplier Boost',
      icon: <Zap className="w-8 h-8 text-yellow-400" />,
      desc: 'Doubles all coins collected during the run for massive score and currency growth!',
      priceCoins: 1000,
      priceDiamonds: 3,
      owned: saveData.powerups?.coinDoublers || 0,
      color: 'from-amber-950 to-yellow-950 border-amber-500/40 text-amber-300',
    },
    {
      key: 'magnetBoosters' as const,
      name: 'Super Magnet Extender',
      icon: <Magnet className="w-8 h-8 text-emerald-400" />,
      desc: 'Extends coin attraction range by 200% and duration by 15 seconds in runs!',
      priceCoins: 750,
      priceDiamonds: 2,
      owned: saveData.powerups?.magnetBoosters || 0,
      color: 'from-emerald-950 to-teal-950 border-emerald-500/40 text-emerald-300',
    },
  ];

  const handleBuyPowerupCoins = (key: 'startingShields' | 'coinDoublers' | 'magnetBoosters', price: number) => {
    if (saveData.coins < price) return;
    const currentQty = saveData.powerups?.[key] || 0;
    const newSave: SaveData = {
      ...saveData,
      coins: saveData.coins - price,
      powerups: {
        ...saveData.powerups,
        [key]: currentQty + 1,
      },
    };
    soundManager.playPowerup();
    onUpdateSave(newSave);
  };

  const handleBuyPowerupDiamonds = (key: 'startingShields' | 'coinDoublers' | 'magnetBoosters', price: number) => {
    if (saveData.diamonds < price) return;
    const currentQty = saveData.powerups?.[key] || 0;
    const newSave: SaveData = {
      ...saveData,
      diamonds: saveData.diamonds - price,
      powerups: {
        ...saveData.powerups,
        [key]: currentQty + 1,
      },
    };
    soundManager.playPowerup();
    onUpdateSave(newSave);
  };

  const selectedBall =
    BALL_CHARACTERS.find((b) => b.id === selectedBallId) || BALL_CHARACTERS[0];
  const isUnlocked = saveData.unlockedBallIds.includes(selectedBall.id);

  // 3D Canvas Preview Animation for Selected Ball
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let angle = 0;

    const renderPreview = () => {
      angle += 0.03;
      const w = (canvas.width = 240);
      const h = (canvas.height = 240);
      const centerX = w / 2;
      const centerY = h / 2;
      const radius = 65;

      ctx.clearRect(0, 0, w, h);

      // Glow behind ball
      ctx.shadowColor = selectedBall.glowColor;
      ctx.shadowBlur = 30;

      // Ball Sphere Radial Gradient
      const grad = ctx.createRadialGradient(
        centerX - radius * 0.3,
        centerY - radius * 0.3,
        radius * 0.1,
        centerX,
        centerY,
        radius
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, selectedBall.primaryColor);
      grad.addColorStop(0.85, selectedBall.secondaryColor);
      grad.addColorStop(1, '#000000');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Spinning Orbit Rings & Details
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.7, 0, Math.PI);
      ctx.stroke();

      ctx.strokeStyle = selectedBall.glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.3, radius * 0.4, Math.PI / 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      animId = requestAnimationFrame(renderPreview);
    };

    animId = requestAnimationFrame(renderPreview);
    return () => cancelAnimationFrame(animId);
  }, [selectedBallId, selectedBall]);

  // Handle Purchasing Ball with Coins
  const handleBuyWithCoins = (ballToBuy: BallCharacter = selectedBall) => {
    if (saveData.coins < ballToBuy.priceCoins) return;

    const newSave: SaveData = {
      ...saveData,
      coins: saveData.coins - ballToBuy.priceCoins,
      unlockedBallIds: saveData.unlockedBallIds.includes(ballToBuy.id)
        ? saveData.unlockedBallIds
        : [...saveData.unlockedBallIds, ballToBuy.id],
      selectedBallId: ballToBuy.id,
    };

    setSelectedBallId(ballToBuy.id);
    soundManager.playPowerup();
    onUpdateSave(newSave);
  };

  // Handle Purchasing Ball with Diamonds
  const handleBuyWithDiamonds = (ballToBuy: BallCharacter = selectedBall) => {
    if (saveData.diamonds < ballToBuy.priceDiamonds) return;

    const newSave: SaveData = {
      ...saveData,
      diamonds: saveData.diamonds - ballToBuy.priceDiamonds,
      unlockedBallIds: saveData.unlockedBallIds.includes(ballToBuy.id)
        ? saveData.unlockedBallIds
        : [...saveData.unlockedBallIds, ballToBuy.id],
      selectedBallId: ballToBuy.id,
    };

    setSelectedBallId(ballToBuy.id);
    soundManager.playPowerup();
    onUpdateSave(newSave);
  };

  // Handle Selecting/Equipping Unlocked Ball
  const handleEquipBallForId = (ballId: string) => {
    const newSave: SaveData = {
      ...saveData,
      selectedBallId: ballId,
    };
    setSelectedBallId(ballId);
    soundManager.playClick();
    onUpdateSave(newSave);
  };

  // Handle Currency Exchange (1 Diamond = 1000 Coins & 1000 Coins = 1 Diamond)
  const handleExecuteExchange = () => {
    if (exchangeDirection === 'dia_to_coins') {
      if (saveData.diamonds < exchangeAmount) return;
      const coinsToAdd = exchangeAmount * 1000;
      const newSave: SaveData = {
        ...saveData,
        diamonds: saveData.diamonds - exchangeAmount,
        coins: saveData.coins + coinsToAdd,
      };
      soundManager.playCoin();
      onUpdateSave(newSave);
    } else {
      const coinsNeeded = exchangeAmount * 1000;
      if (saveData.coins < coinsNeeded) return;
      const newSave: SaveData = {
        ...saveData,
        coins: saveData.coins - coinsNeeded,
        diamonds: saveData.diamonds + exchangeAmount,
      };
      soundManager.playDiamond();
      onUpdateSave(newSave);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 select-none animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-purple-500/30 rounded-3xl max-w-4xl w-full h-[90vh] flex flex-col shadow-2xl shadow-purple-950/90 overflow-hidden">
        {/* Header Bar */}
        <div className="p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-900/40 rounded-2xl border border-purple-500/40 text-purple-300">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 uppercase tracking-wide">
                GALAXY BALL SHOP
              </h2>
              <p className="text-xs text-slate-400">Unlock cosmic character themes & exchange currency</p>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-2xl border border-slate-700 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Currency & Mode Tabs Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab('shop');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'shop'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/50'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              Ball Skins
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab('powerups');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'powerups'
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg shadow-amber-950/50'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-4 h-4 text-yellow-300" />
              <span>Power-Up Boosters</span>
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveTab('exchange');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'exchange'
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4 text-cyan-300" />
              <span>Currency Exchange</span>
            </button>
          </div>

          <div className="flex items-center gap-4 bg-slate-900 px-3.5 py-1.5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-1.5 text-yellow-400 font-bold text-sm">
              <Coins className="w-4 h-4" />
              <span>{saveData.coins.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1.5 text-purple-400 font-bold text-sm">
              <Gem className="w-4 h-4" />
              <span>{saveData.diamonds.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'shop' ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-full">
              {/* Ball Character List Grid (Left Side) */}
              <div className="md:col-span-7 grid grid-cols-2 gap-3 auto-rows-max">
                {BALL_CHARACTERS.map((ball) => {
                  const unlocked = saveData.unlockedBallIds.includes(ball.id);
                  const isSelected = ball.id === selectedBallId;
                  const isEquipped = saveData.selectedBallId === ball.id;
                  const canAffordCoins = saveData.coins >= ball.priceCoins;

                  return (
                    <div
                      key={ball.id}
                      onClick={() => {
                        soundManager.playClick();
                        setSelectedBallId(ball.id);
                        if (unlocked) {
                          handleEquipBallForId(ball.id);
                        }
                      }}
                      className={`relative p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-purple-950/60 border-purple-500 shadow-lg shadow-purple-950/50 ring-2 ring-purple-500/40'
                          : 'bg-slate-900/60 hover:bg-slate-850 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-700/60"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, #ffffff, ${ball.primaryColor}, ${ball.secondaryColor})`,
                            boxShadow: `0 0 10px ${ball.glowColor}`,
                          }}
                        />

                        {isEquipped ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow">
                            <Check className="w-3 h-3 text-emerald-400" /> EQUIPPED
                          </span>
                        ) : unlocked ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEquipBallForId(ball.id);
                            }}
                            className="px-3 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-[10px] font-black uppercase tracking-wider shadow transition-all active:scale-95 cursor-pointer flex items-center gap-1"
                          >
                            <Sparkles className="w-3 h-3 text-yellow-300" /> EQUIP
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBallId(ball.id);
                            }}
                            className="flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40 hover:bg-amber-500/30 transition-all cursor-pointer"
                          >
                            <Lock className="w-3 h-3" /> BUY
                          </button>
                        )}
                      </div>

                      <div>
                        <div className="text-sm font-bold text-slate-100">{ball.name}</div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[10px] uppercase font-mono text-purple-300 bg-purple-950/80 px-2 py-0.5 rounded border border-purple-500/30">
                            {ball.rarity}
                          </span>
                          {!unlocked && (
                            <span className={`text-xs font-bold flex items-center gap-1 ${canAffordCoins ? 'text-amber-400' : 'text-slate-400'}`}>
                              <Coins className="w-3 h-3" />
                              {ball.priceCoins > 0 ? ball.priceCoins.toLocaleString() : 'FREE'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live Preview & Purchase Details Panel (Right Side) */}
              <div className="md:col-span-5 bg-slate-950/80 border border-slate-800 rounded-3xl p-5 flex flex-col items-center justify-between text-center">
                <div className="w-full flex flex-col items-center">
                  <span className="px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-purple-300 text-xs font-bold uppercase tracking-wider mb-2">
                    {selectedBall.rarity} RARITY
                  </span>
                  <h3 className="text-xl font-black text-slate-100">{selectedBall.name}</h3>

                  {/* Canvas Preview */}
                  <div className="my-3 relative flex items-center justify-center">
                    <canvas ref={previewCanvasRef} className="w-48 h-48" />
                  </div>

                  <p className="text-xs text-slate-400 px-2 mb-4">{selectedBall.description}</p>
                </div>

                {/* Purchase / Equip Controls */}
                <div className="w-full space-y-2">
                  {saveData.selectedBallId === selectedBall.id ? (
                    <div className="w-full py-3.5 bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50">
                      <Check className="w-5 h-5 text-emerald-400" />
                      <span>EQUIPPED & ACTIVE IN GAME</span>
                    </div>
                  ) : isUnlocked ? (
                    <button
                      onClick={() => handleEquipBallForId(selectedBall.id)}
                      className="w-full py-4 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg shadow-purple-900/60 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-5 h-5 text-yellow-300" />
                      <span>EQUIP & PLAY WITH THIS SKIN</span>
                    </button>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      <button
                        onClick={() => handleBuyWithCoins(selectedBall)}
                        disabled={saveData.coins < selectedBall.priceCoins}
                        className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg ${
                          saveData.coins >= selectedBall.priceCoins
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-amber-950/60 active:scale-95 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                        }`}
                      >
                        <Coins className="w-5 h-5 text-slate-950" />
                        <span>BUY NOW FOR {selectedBall.priceCoins.toLocaleString()} COINS</span>
                      </button>

                      <button
                        onClick={() => handleBuyWithDiamonds(selectedBall)}
                        disabled={saveData.diamonds < selectedBall.priceDiamonds}
                        className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg ${
                          saveData.diamonds >= selectedBall.priceDiamonds
                            ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-950/60 active:scale-95 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                        }`}
                      >
                        <Gem className="w-5 h-5 text-purple-200" />
                        <span>BUY NOW FOR {selectedBall.priceDiamonds.toLocaleString()} DIAMONDS</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === 'powerups' ? (
            /* Power-Up Boosters Tab */
            <div className="space-y-4 max-w-2xl mx-auto my-2">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400 uppercase tracking-wide">
                  POWER-UP BOOSTERS
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Stock up on powerful game boosts to dominate run high scores!
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {powerupItems.map((item) => {
                  const canBuyCoins = saveData.coins >= item.priceCoins;
                  const canBuyDiamonds = saveData.diamonds >= item.priceDiamonds;

                  return (
                    <div
                      key={item.key}
                      className={`p-5 rounded-3xl bg-gradient-to-br ${item.color} border flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl`}
                    >
                      <div className="flex items-center gap-4 text-left">
                        <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 shadow">
                          {item.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-base font-black text-slate-100">{item.name}</h4>
                            <span className="px-2 py-0.5 rounded-md bg-purple-900/80 border border-purple-500/40 text-[11px] font-bold text-purple-300">
                              Owned: {item.owned}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1 max-w-sm leading-relaxed">{item.desc}</p>
                        </div>
                      </div>

                      <div className="flex flex-row sm:flex-col gap-2 w-full sm:w-auto">
                        <button
                          onClick={() => handleBuyPowerupCoins(item.key, item.priceCoins)}
                          disabled={!canBuyCoins}
                          className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase flex items-center justify-center gap-1.5 transition-all ${
                            canBuyCoins
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md active:scale-95 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                          }`}
                        >
                          <Coins className="w-4 h-4" />
                          <span>BUY ({item.priceCoins.toLocaleString()} 🪙)</span>
                        </button>

                        <button
                          onClick={() => handleBuyPowerupDiamonds(item.key, item.priceDiamonds)}
                          disabled={!canBuyDiamonds}
                          className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase flex items-center justify-center gap-1.5 transition-all ${
                            canBuyDiamonds
                              ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md active:scale-95 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                          }`}
                        >
                          <Gem className="w-4 h-4" />
                          <span>BUY ({item.priceDiamonds} 💎)</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Currency Exchange Tab (1 Diamond ⇄ 1000 Coins) */
            <div className="max-w-md mx-auto my-4 bg-slate-950/80 border border-slate-800 rounded-3xl p-6 text-center shadow-xl">
              <div className="w-16 h-16 rounded-3xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-cyan-950/50">
                <ArrowRightLeft className="w-8 h-8" />
              </div>

              <h3 className="text-2xl font-black text-slate-100 mb-1">CURRENCY EXCHANGE</h3>
              <p className="text-xs text-slate-400 mb-5">
                Official Galactic Exchange Rate: <strong className="text-purple-300">1 Diamond = 1,000 Coins</strong>
              </p>

              {/* Conversion Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 mb-5">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setExchangeDirection('dia_to_coins');
                    setExchangeAmount(1);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    exchangeDirection === 'dia_to_coins'
                      ? 'bg-purple-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Diamonds ➔ Coins
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setExchangeDirection('coins_to_dia');
                    setExchangeAmount(1);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    exchangeDirection === 'coins_to_dia'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Coins ➔ Diamonds
                </button>
              </div>

              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 mb-6 space-y-4">
                {exchangeDirection === 'dia_to_coins' ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Diamonds to Spend:</span>
                      <div className="flex items-center gap-1.5">
                        {[1, 5, 10, 25].map((amt) => (
                          <button
                            key={amt}
                            onClick={() => setExchangeAmount(amt)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                              exchangeAmount === amt
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {amt} 💎
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-4 bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <div className="flex items-center gap-1.5 text-purple-400 font-bold text-base">
                        <Gem className="w-5 h-5" />
                        <span>{exchangeAmount}</span>
                      </div>
                      <span className="text-slate-500 font-bold">➔</span>
                      <div className="flex items-center gap-1.5 text-yellow-400 font-bold text-base">
                        <Coins className="w-5 h-5" />
                        <span>{(exchangeAmount * 1000).toLocaleString()}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Diamonds to Buy:</span>
                      <div className="flex items-center gap-1.5">
                        {[1, 5, 10, 25].map((amt) => (
                          <button
                            key={amt}
                            onClick={() => setExchangeAmount(amt)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                              exchangeAmount === amt
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            +{amt} 💎
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-4 bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <div className="flex items-center gap-1.5 text-yellow-400 font-bold text-base">
                        <Coins className="w-5 h-5" />
                        <span>{(exchangeAmount * 1000).toLocaleString()}</span>
                      </div>
                      <span className="text-slate-500 font-bold">➔</span>
                      <div className="flex items-center gap-1.5 text-purple-400 font-bold text-base">
                        <Gem className="w-5 h-5" />
                        <span>+{exchangeAmount}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={handleExecuteExchange}
                disabled={
                  exchangeDirection === 'dia_to_coins'
                    ? saveData.diamonds < exchangeAmount
                    : saveData.coins < exchangeAmount * 1000
                }
                className={`w-full py-4 rounded-2xl font-black text-base uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  (exchangeDirection === 'dia_to_coins' && saveData.diamonds >= exchangeAmount) ||
                  (exchangeDirection === 'coins_to_dia' && saveData.coins >= exchangeAmount * 1000)
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-950/50 active:scale-95 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                }`}
              >
                <Sparkles className="w-5 h-5 text-yellow-300" />
                <span>
                  {exchangeDirection === 'dia_to_coins'
                    ? `Get ${(exchangeAmount * 1000).toLocaleString()} Coins`
                    : `Buy ${exchangeAmount} Diamond${exchangeAmount > 1 ? 's' : ''} for ${(exchangeAmount * 1000).toLocaleString()} Coins`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
