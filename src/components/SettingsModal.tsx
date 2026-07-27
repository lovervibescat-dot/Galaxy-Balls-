import React, { useState } from 'react';
import { SaveData } from '../types/game';
import { SaveManager } from '../services/storage';
import { soundManager } from '../services/audio';
import { X, User, Volume2, VolumeX, Sliders, HelpCircle, Upload, Check, Trash2, AlertTriangle, Camera, Mail, Share2 } from 'lucide-react';

interface SettingsModalProps {
  saveData: SaveData;
  onUpdateSave: (newSave: SaveData) => void;
  onOpenHowToPlay: () => void;
  onOpenFeedback: () => void;
  onClose: () => void;
}

const AVATAR_PRESETS = [
  { id: 'avatar_astronaut', name: 'Astronaut', icon: '👨‍🚀' },
  { id: 'avatar_alien', name: 'Cosmic Alien', icon: '👽' },
  { id: 'avatar_robot', name: 'Cyber Bot', icon: '🤖' },
  { id: 'avatar_star', name: 'Supernova', icon: '🌟' },
  { id: 'avatar_ring', name: 'Saturn Orb', icon: '🪐' },
  { id: 'avatar_comet', name: 'Space Comet', icon: '☄️' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  saveData,
  onUpdateSave,
  onOpenHowToPlay,
  onOpenFeedback,
  onClose,
}) => {
  const [displayName, setDisplayName] = useState(saveData.profile.displayName);
  const [selectedAvatarId, setSelectedAvatarId] = useState(saveData.profile.avatarId);
  const [customAvatarUrl, setCustomAvatarUrl] = useState(saveData.profile.customAvatarUrl || '');

  const [sfxVol, setSfxVol] = useState(saveData.settings.sfxVolume);
  const [bgmVol, setBgmVol] = useState(saveData.settings.bgmVolume);
  const [sensitivity, setSensitivity] = useState(saveData.settings.sensitivity);
  const [isMuted, setIsMuted] = useState(saveData.settings.muted);
  const [hideControls, setHideControls] = useState<boolean>(saveData.settings.hideControls || false);

  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // Profile Avatar Upload Handler
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setCustomAvatarUrl(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = () => {
    const updated: SaveData = {
      ...saveData,
      profile: {
        ...saveData.profile,
        displayName: displayName.trim() || 'Space Traveler',
        avatarId: selectedAvatarId,
        customAvatarUrl,
      },
      settings: {
        ...saveData.settings,
        sfxVolume: sfxVol,
        bgmVolume: bgmVol,
        sensitivity,
        muted: isMuted,
        hideControls,
      },
    };

    soundManager.setVolumes(sfxVol, bgmVol, isMuted);
    soundManager.playClick();
    onUpdateSave(updated);
    onClose();
  };

  const handleResetAllData = () => {
    soundManager.playCrash();
    const freshSave = SaveManager.reset();
    onUpdateSave(freshSave);
    setShowResetConfirm(false);
    onClose();
  };

  const currentPreset = AVATAR_PRESETS.find((p) => p.id === selectedAvatarId) || AVATAR_PRESETS[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-purple-500/30 rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl shadow-purple-950/90 overflow-hidden relative">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-900/40 rounded-2xl border border-purple-500/40 text-purple-300">
              <User className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-300 uppercase">
              SETTINGS & PROFILE
            </h2>
          </div>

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

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Profile Section & Avatar Area */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>Pilot Profile & Avatar</span>
            </h3>

            {/* Active Avatar Badge & Display Area */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-purple-500/30 flex items-center gap-4 shadow-inner">
              <div className="relative">
                {customAvatarUrl ? (
                  <img
                    src={customAvatarUrl}
                    alt="Pilot Avatar"
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-purple-400 shadow-lg shadow-purple-950/80"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-900 to-indigo-950 border-2 border-purple-400 flex items-center justify-center text-3xl shadow-lg shadow-purple-950/80">
                    {currentPreset.icon}
                  </div>
                )}
                <label className="absolute -bottom-1 -right-1 p-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl border border-slate-900 shadow cursor-pointer transition-transform hover:scale-110">
                  <Camera className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold uppercase text-purple-300 tracking-wider">Active Pilot</div>
                <div className="text-base font-black text-slate-100 truncate">{displayName || 'Space Traveler'}</div>
                <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{customAvatarUrl ? 'Custom Photo Avatar' : currentPreset.name}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Edit Pilot Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={20}
                className="w-full bg-slate-950 border border-slate-700 focus:border-purple-500 rounded-xl px-4 py-2.5 text-sm text-slate-100 outline-none transition-colors"
                placeholder="Enter pilot name..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Choose Preset Avatar
              </label>

              {/* Preset Avatars */}
              <div className="grid grid-cols-6 gap-2 mb-3">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      soundManager.playClick();
                      setSelectedAvatarId(preset.id);
                      setCustomAvatarUrl('');
                    }}
                    className={`p-2.5 rounded-xl border text-xl flex items-center justify-center transition-all ${
                      selectedAvatarId === preset.id && !customAvatarUrl
                        ? 'bg-purple-900/80 border-purple-400 shadow-md shadow-purple-950/80 scale-105'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                    title={preset.name}
                  >
                    {preset.icon}
                  </button>
                ))}
              </div>

              {/* Upload Custom Picture Option */}
              <div className="flex items-center gap-3">
                <label className="w-full py-2.5 px-4 bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs font-bold text-slate-200 cursor-pointer transition-colors flex items-center justify-center gap-2">
                  <Upload className="w-4 h-4 text-cyan-400" />
                  <span>Upload Custom Profile Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="h-[1px] bg-slate-800" />

          {/* Audio Controls */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
                <Volume2 className="w-4 h-4" />
                <span>Audio Volumes</span>
              </h3>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsMuted(!isMuted);
                }}
                className={`p-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  isMuted
                    ? 'bg-red-950/80 border-red-500/40 text-red-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{isMuted ? 'Muted' : 'Sound On'}</span>
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Sound Effects (SFX)</span>
                <span>{Math.round(sfxVol * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={sfxVol}
                onChange={(e) => setSfxVol(parseFloat(e.target.value))}
                className="w-full accent-purple-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Space Music (BGM)</span>
                <span>{Math.round(bgmVol * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={bgmVol}
                onChange={(e) => setBgmVol(parseFloat(e.target.value))}
                className="w-full accent-cyan-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          <div className="h-[1px] bg-slate-800" />

          {/* Controls Settings */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
              <Sliders className="w-4 h-4" />
              <span>Gameplay Controls</span>
            </h3>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Swipe / Lane Switch Speed</span>
                <span>{sensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={sensitivity}
                onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                className="w-full accent-indigo-500 bg-slate-950 h-2 rounded-lg cursor-pointer"
              />
            </div>

            {/* Toggle Button for Onscreen Touch Arrows */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-200 block">Hide Onscreen Touch Arrows</span>
                <span className="text-[10px] text-slate-400">Removes onscreen arrow buttons for a cleaner view (use swipes/keyboard)</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setHideControls(!hideControls);
                }}
                className={`px-3.5 py-1.5 rounded-xl font-bold text-xs uppercase transition-all ${
                  hideControls
                    ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {hideControls ? 'Hidden' : 'Visible'}
              </button>
            </div>
          </div>

          <div className="h-[1px] bg-slate-800" />

          {/* How to Play, Reach Us & Reset Controls */}
          <div className="space-y-3">
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenFeedback();
              }}
              className="w-full py-3 bg-purple-950/60 hover:bg-purple-900/80 border border-purple-500/40 rounded-2xl text-xs font-bold text-purple-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Mail className="w-4 h-4 text-cyan-300" />
              <span>Reach Us & Share Feedback</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onOpenHowToPlay();
              }}
              className="w-full py-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-xs font-bold text-cyan-300 flex items-center justify-center gap-2 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Open How To Play Guide</span>
            </button>

            {/* RESET ALL DATA BUTTON */}
            <button
              onClick={() => {
                soundManager.playClick();
                setShowResetConfirm(true);
              }}
              className="w-full py-3 bg-red-950/60 hover:bg-red-900/80 border border-red-500/40 rounded-2xl text-xs font-extrabold text-red-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
              <span>Reset All Game Data & Progress</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex justify-end">
          <button
            onClick={handleSaveSettings}
            className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-purple-950/50 flex items-center gap-2 text-sm transition-all active:scale-95"
          >
            <Check className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>

        {/* Reset Confirmation Overlay Modal */}
        {showResetConfirm && (
          <div className="absolute inset-0 z-50 bg-slate-950/95 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center animate-in fade-in duration-150">
            <div className="w-16 h-16 rounded-full bg-red-950/80 border-2 border-red-500/60 text-red-400 flex items-center justify-center mb-4 shadow-xl shadow-red-950/80 animate-bounce">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-black text-red-400 uppercase tracking-wide mb-2">
              RESET EVERYTHING?
            </h3>

            <p className="text-xs text-slate-300 max-w-xs leading-relaxed mb-6">
              This will permanently delete your <strong className="text-white">High Score</strong>, <strong className="text-yellow-400">Coins</strong>, <strong className="text-purple-300">Diamonds</strong>, <strong className="text-cyan-300">Pilot Name & Photos</strong>, <strong className="text-pink-300">Unlocked Skins</strong>, and <strong className="text-emerald-300">Powerups</strong>.
            </p>

            <div className="flex flex-col gap-2.5 w-full max-w-xs">
              <button
                onClick={handleResetAllData}
                className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-red-950/80 transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>YES, ERASE & RESET ALL</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setShowResetConfirm(false);
                }}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-700 transition-colors"
              >
                CANCEL
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
