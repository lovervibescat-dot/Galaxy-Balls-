import React, { useEffect, useRef, useState } from 'react';
import { SaveData, RunStats } from '../types/game';
import { BALL_CHARACTERS } from '../data/balls';
import { GalaxyRunnerEngine } from '../game/runnerEngine';
import { GameHUD } from './GameHUD';
import { RespawnModal } from './RespawnModal';
import { soundManager } from '../services/audio';

interface GameCanvasProps {
  saveData: SaveData;
  onUpdateSave: (newSave: SaveData) => void;
  onGameOver: (stats: RunStats) => void;
  onPause: () => void;
  isPaused: boolean;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  saveData,
  onUpdateSave,
  onGameOver,
  onPause,
  isPaused,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GalaxyRunnerEngine | null>(null);

  const [reviveCount, setReviveCount] = useState<number>(0);
  const [showRespawnModal, setShowRespawnModal] = useState<boolean>(false);
  const [pendingStats, setPendingStats] = useState<RunStats | null>(null);

  const [runStats, setRunStats] = useState<RunStats>({
    score: 0,
    distance: 0,
    coinsCollected: 0,
    diamondsCollected: 0,
    isNewHighScore: false,
    speed: 480,
    activeShield: false,
    magnetTimer: 0,
    multiplier: 1.0,
  });

  const selectedBall =
    BALL_CHARACTERS.find((b) => b.id === saveData.selectedBallId) || BALL_CHARACTERS[0];

  // Initialize Canvas Engine & Resize Listener
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Resize canvas to window dimensions
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const handleResize = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Instantiate Engine
    const engine = new GalaxyRunnerEngine(
      canvas,
      selectedBall,
      saveData.settings.sensitivity,
      (finalStats) => {
        soundManager.stopBGM();
        // If reviveCount < 2, trigger 10-second respawn alert dialog
        if (reviveCount < 2) {
          setPendingStats(finalStats);
          setShowRespawnModal(true);
        } else {
          onGameOver(finalStats);
        }
      },
      (currentStats) => {
        setRunStats(currentStats);
      }
    );

    // Check if starting shield is available in inventory and consume 1
    if ((saveData.powerups?.startingShields || 0) > 0) {
      engine.enableStartingShield();
      onUpdateSave({
        ...saveData,
        powerups: {
          ...saveData.powerups,
          startingShields: (saveData.powerups?.startingShields || 1) - 1,
        },
      });
    }

    engineRef.current = engine;
    engine.start();
    soundManager.startBGM();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (engineRef.current) {
        engineRef.current.stop();
        engineRef.current = null;
      }
      soundManager.stopBGM();
    };
  }, [saveData.selectedBallId, reviveCount]);

  // Handle Revive Actions
  const handleReviveWithCoins = (costCoins: number) => {
    if (saveData.coins < costCoins) return;

    const newSave: SaveData = {
      ...saveData,
      coins: saveData.coins - costCoins,
    };
    onUpdateSave(newSave);
    setReviveCount((prev) => prev + 1);
    setShowRespawnModal(false);
    soundManager.startBGM();
    engineRef.current?.revivePlayer();
  };

  const handleReviveWithDiamonds = (costDiamonds: number) => {
    if (saveData.diamonds < costDiamonds) return;

    const newSave: SaveData = {
      ...saveData,
      diamonds: saveData.diamonds - costDiamonds,
    };
    onUpdateSave(newSave);
    setReviveCount((prev) => prev + 1);
    setShowRespawnModal(false);
    soundManager.startBGM();
    engineRef.current?.revivePlayer();
  };

  const handleSkipRespawn = () => {
    setShowRespawnModal(false);
    if (pendingStats) {
      onGameOver(pendingStats);
    }
  };

  // Handle Pause / Resume state changes
  useEffect(() => {
    if (!engineRef.current) return;
    if (isPaused) {
      engineRef.current.pause();
    } else {
      engineRef.current.resume();
    }
  }, [isPaused]);

  const lastTapTimeRef = useRef<number>(0);

  const totalPowerupsOwned =
    (saveData.powerups?.startingShields || 0) +
    (saveData.powerups?.coinDoublers || 0) +
    (saveData.powerups?.magnetBoosters || 0);

  // Activate Power-ups bought from shop upon double tap
  const handleActivatePowerup = () => {
    if (!engineRef.current || isPaused || showRespawnModal) return;

    const powerups = saveData.powerups || { startingShields: 0, coinDoublers: 0, magnetBoosters: 0 };
    let activated = false;
    let newPowerups = { ...powerups };

    // 1. Activate Coin Doubler from inventory
    if (newPowerups.coinDoublers > 0) {
      engineRef.current.activateDoubleCoins(15.0);
      newPowerups.coinDoublers -= 1;
      activated = true;
    }

    // 2. Activate Magnet Booster from inventory
    if (newPowerups.magnetBoosters > 0) {
      engineRef.current.activateMagnet(15.0);
      newPowerups.magnetBoosters -= 1;
      activated = true;
    }

    // 3. Activate Shield from inventory
    if (newPowerups.startingShields > 0 && !runStats.activeShield) {
      engineRef.current.activateShield();
      newPowerups.startingShields -= 1;
      activated = true;
    }

    if (activated) {
      onUpdateSave({
        ...saveData,
        powerups: newPowerups,
      });
      soundManager.playPowerup();
    }
    // If 0 powerups in shop inventory, do nothing!
  };

  // Keyboard Controls (Arrow Keys & WASD + E/Space for Powerup)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!engineRef.current || isPaused || showRespawnModal) return;

      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          engineRef.current.moveLeft();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          engineRef.current.moveRight();
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
        case ' ':
          engineRef.current.jump();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          engineRef.current.duck();
          break;
        case 'e':
        case 'E':
        case 'b':
        case 'B':
          handleActivatePowerup();
          break;
        case 'p':
        case 'P':
        case 'Escape':
          onPause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaused, onPause, showRespawnModal, saveData, runStats]);

  // Touch Swipe & Double Tap Gesture Detection
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const now = performance.now();
    if (now - lastTapTimeRef.current < 320) {
      // Double Tap Detected on Screen / Ball!
      handleActivatePowerup();
      lastTapTimeRef.current = 0;
    } else {
      lastTapTimeRef.current = now;
    }

    if (e.touches.length > 0) {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || !engineRef.current || isPaused || showRespawnModal) return;
    if (e.changedTouches.length === 0) return;

    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    const minSwipeDist = 25;

    if (Math.abs(dx) > Math.abs(dy)) {
      // Horizontal Swipe
      if (dx > minSwipeDist) {
        engineRef.current.moveRight();
      } else if (dx < -minSwipeDist) {
        engineRef.current.moveLeft();
      }
    } else {
      // Vertical Swipe
      if (dy > minSwipeDist) {
        engineRef.current.duck();
      } else if (dy < -minSwipeDist) {
        engineRef.current.jump();
      }
    }
  };

  const handleCanvasDoubleClick = () => {
    handleActivatePowerup();
  };

  return (
    <div
      className="relative w-full h-screen overflow-hidden select-none bg-slate-950"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onDoubleClick={handleCanvasDoubleClick}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      <GameHUD
        stats={runStats}
        hideControls={saveData.settings.hideControls}
        totalPowerupsOwned={totalPowerupsOwned}
        onPause={onPause}
        onTriggerLeft={() => engineRef.current?.moveLeft()}
        onTriggerRight={() => engineRef.current?.moveRight()}
        onTriggerJump={() => engineRef.current?.jump()}
        onTriggerDuck={() => engineRef.current?.duck()}
        onTriggerActivatePowerup={handleActivatePowerup}
      />

      {/* 10-Second Emergency Respawn Modal */}
      {showRespawnModal && pendingStats && (
        <RespawnModal
          stats={pendingStats}
          saveData={saveData}
          reviveCount={reviveCount}
          onReviveWithCoins={handleReviveWithCoins}
          onReviveWithDiamonds={handleReviveWithDiamonds}
          onSkip={handleSkipRespawn}
        />
      )}
    </div>
  );
};
