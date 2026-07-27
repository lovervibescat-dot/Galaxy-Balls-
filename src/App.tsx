import React, { useState, useEffect } from 'react';
import { SaveData, GameView, RunStats, HighScoreRecord } from './types/game';
import { SaveManager } from './services/storage';
import { soundManager } from './services/audio';

import { MainMenu } from './components/MainMenu';
import { GameCanvas } from './components/GameCanvas';
import { PauseModal } from './components/PauseModal';
import { GameOverModal } from './components/GameOverModal';
import { ShopModal } from './components/ShopModal';
import { SettingsModal } from './components/SettingsModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { FeedbackModal } from './components/FeedbackModal';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => SaveManager.loadSave());
  const [currentView, setCurrentView] = useState<GameView>('main_menu');
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const [activeRunStats, setActiveRunStats] = useState<RunStats | null>(null);

  // Sync Audio volume and trigger BGM playback on startup and user interaction
  useEffect(() => {
    soundManager.setVolumes(
      saveData.settings.sfxVolume,
      saveData.settings.bgmVolume,
      saveData.settings.muted
    );

    if (!saveData.settings.muted && saveData.settings.bgmVolume > 0) {
      soundManager.startBGM();
    } else {
      soundManager.stopBGM();
    }
  }, [saveData.settings]);

  // Ensure AudioContext unlocks on first user interaction in browser
  useEffect(() => {
    const handleFirstUserInteraction = () => {
      if (!saveData.settings.muted && saveData.settings.bgmVolume > 0) {
        soundManager.startBGM();
      }
    };
    window.addEventListener('pointerdown', handleFirstUserInteraction, { once: true });
    window.addEventListener('keydown', handleFirstUserInteraction, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstUserInteraction);
      window.removeEventListener('keydown', handleFirstUserInteraction);
    };
  }, [saveData.settings]);

  const handleUpdateSave = (newSave: SaveData) => {
    setSaveData(newSave);
    SaveManager.save(newSave);
  };

  const handlePlayGame = () => {
    setIsPaused(false);
    setActiveRunStats(null);
    setCurrentView('playing');
  };

  const handlePauseGame = () => {
    setIsPaused(true);
    setCurrentView('paused');
  };

  const handleResumeGame = () => {
    setIsPaused(false);
    setCurrentView('playing');
  };

  const handleStartOver = () => {
    setIsPaused(false);
    setActiveRunStats(null);
    setCurrentView('playing');
  };

  const handleReturnToMenu = () => {
    setIsPaused(false);
    setActiveRunStats(null);
    setCurrentView('main_menu');
  };

  const handleGameOver = (finalStats: RunStats) => {
    const isNewHighScore = finalStats.score > saveData.highScore;
    const newHighScore = isNewHighScore ? finalStats.score : saveData.highScore;

    const newRecord: HighScoreRecord = {
      id: `run_${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      score: finalStats.score,
      distance: finalStats.distance,
      coins: finalStats.coinsCollected,
      diamonds: finalStats.diamondsCollected,
      ballName: saveData.selectedBallId,
    };

    const updatedSave: SaveData = {
      ...saveData,
      coins: saveData.coins + finalStats.coinsCollected,
      diamonds: saveData.diamonds + finalStats.diamondsCollected,
      highScore: newHighScore,
      highScores: [newRecord, ...saveData.highScores].slice(0, 20),
      stats: {
        totalRuns: saveData.stats.totalRuns + 1,
        totalDistance: saveData.stats.totalDistance + finalStats.distance,
        totalCoins: saveData.stats.totalCoins + finalStats.coinsCollected,
        totalDiamonds: saveData.stats.totalDiamonds + finalStats.diamondsCollected,
      },
    };

    handleUpdateSave(updatedSave);
    setActiveRunStats({ ...finalStats, isNewHighScore });
    setCurrentView('game_over');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-hidden relative">
      {/* 1. Main Menu View */}
      {currentView === 'main_menu' && (
        <MainMenu
          saveData={saveData}
          onPlay={handlePlayGame}
          onOpenShop={() => setCurrentView('shop')}
          onOpenSettings={() => setCurrentView('settings')}
          onOpenHowToPlay={() => setCurrentView('how_to_play')}
          onOpenFeedback={() => setCurrentView('feedback')}
        />
      )}

      {/* 2. Playing / Canvas View */}
      {(currentView === 'playing' || currentView === 'paused') && (
        <GameCanvas
          saveData={saveData}
          onUpdateSave={handleUpdateSave}
          onGameOver={handleGameOver}
          onPause={handlePauseGame}
          isPaused={isPaused}
        />
      )}

      {/* 3. Pause Overlay Modal */}
      {currentView === 'paused' && (
        <PauseModal
          onResume={handleResumeGame}
          onStartOver={handleStartOver}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {/* 4. Game Over / High Score Celebration Modal */}
      {currentView === 'game_over' && activeRunStats && (
        <GameOverModal
          stats={activeRunStats}
          highScore={saveData.highScore}
          onPlayAgain={handleStartOver}
          onReturnToMenu={handleReturnToMenu}
          onOpenFeedback={() => setCurrentView('feedback')}
        />
      )}

      {/* 5. Ball Shop & Customizer Modal */}
      {currentView === 'shop' && (
        <ShopModal
          saveData={saveData}
          onUpdateSave={handleUpdateSave}
          onClose={() => setCurrentView('main_menu')}
        />
      )}

      {/* 6. Settings Modal */}
      {currentView === 'settings' && (
        <SettingsModal
          saveData={saveData}
          onUpdateSave={handleUpdateSave}
          onOpenHowToPlay={() => setCurrentView('how_to_play')}
          onOpenFeedback={() => setCurrentView('feedback')}
          onClose={() => setCurrentView('main_menu')}
        />
      )}

      {/* 7. How To Play Modal */}
      {currentView === 'how_to_play' && (
        <HowToPlayModal onClose={() => setCurrentView('main_menu')} />
      )}

      {/* 8. Feedback & Share Modal */}
      {currentView === 'feedback' && (
        <FeedbackModal
          highScore={saveData.highScore}
          onClose={() => setCurrentView('main_menu')}
        />
      )}
    </div>
  );
}
