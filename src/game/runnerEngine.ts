import { BallCharacter, RunStats, ActivePowerup } from '../types/game';
import { soundManager } from '../services/audio';

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape?: 'spark' | 'star' | 'ring' | 'circle';
}

export interface ShootingStar {
  x: number;
  y: number;
  length: number;
  speed: number;
  angle: number;
  alpha: number;
  life: number;
}

export interface Obstacle {
  id: string;
  type: 'wall_low' | 'wall_high' | 'pylon_full' | 'asteroid_moving';
  lane: number; // -1, 0, 1
  z: number;
  xOffset?: number;
  vx?: number;
  passed?: boolean;
}

export interface Pickup {
  id: string;
  type: 'coin' | 'diamond' | 'shield' | 'magnet';
  lane: number; // -1, 0, 1
  z: number;
  yOffset: number; // For floating/jump coins
  collected?: boolean;
}

export class GalaxyRunnerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animFrameId: number | null = null;
  private lastTime = 0;

  // Configuration & Selected Ball
  private ballConfig: BallCharacter;
  private sensitivity = 1.0;
  private onGameOver: (stats: RunStats) => void;
  private onStatsUpdate: (stats: RunStats) => void;

  // Game World Constants
  private readonly LANE_WIDTH = 185;
  private readonly HORIZON_RATIO = 0.32; // Horizon Y position ratio
  private readonly MAX_Z = 2200; // Far clipping plane stretched for longer reaction time
  private readonly PLAYER_Z = 120; // Player depth near camera

  // Player State
  private currentLane = 0; // -1, 0, 1
  private targetX = 0;
  private playerX = 0;
  private playerY = 0; // Height off ground
  private playerVy = 0;
  private isGrounded = true;
  private isDucking = false;
  private duckTimer = 0;
  private ballRotationAngle = 0;

  // Powerups & Multipliers
  private shieldActive = false;
  private magnetTimer = 0; // seconds remaining
  private magnetMaxDuration = 15.0;
  private doubleCoinsTimer = 0; // seconds remaining
  private doubleCoinsMaxDuration = 15.0;

  // Run Stats
  private distance = 0;
  private score = 0;
  private coinsCollected = 0;
  private diamondsCollected = 0;
  private baseSpeed = 440; // Base speed at start
  private currentSpeed = 440;
  private isRunning = false;
  private isPaused = false;

  // Entities
  private obstacles: Obstacle[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private stars: { x: number; y: number; size: number; alpha: number; twinkleSpeed: number }[] = [];
  private shootingStars: ShootingStar[] = [];

  // Spawning logic
  private nextObstacleZ = 800;
  private nextPickupZ = 600;

  constructor(
    canvas: HTMLCanvasElement,
    ballConfig: BallCharacter,
    sensitivity: number,
    onGameOver: (stats: RunStats) => void,
    onStatsUpdate: (stats: RunStats) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D canvas context');
    this.ctx = context;
    this.ballConfig = ballConfig;
    this.sensitivity = sensitivity;
    this.onGameOver = onGameOver;
    this.onStatsUpdate = onStatsUpdate;

    this.initStarfield();
  }

  private initStarfield() {
    this.stars = [];
    for (let i = 0; i < 180; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.75, // Upper 75% of screen
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 0.03 + 0.005,
      });
    }
  }

  public updateConfig(ballConfig: BallCharacter, sensitivity: number) {
    this.ballConfig = ballConfig;
    this.sensitivity = sensitivity;
  }

  public start() {
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.resetState();
    this.loop(this.lastTime);
  }

  public pause() {
    this.isPaused = true;
  }

  public resume() {
    if (!this.isRunning) return;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public stop() {
    this.isRunning = false;
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  private resetState() {
    this.currentLane = 0;
    this.targetX = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.isDucking = false;
    this.duckTimer = 0;
    this.ballRotationAngle = 0;

    this.shieldActive = false;
    this.magnetTimer = 0;
    this.doubleCoinsTimer = 0;

    this.distance = 0;
    this.score = 0;
    this.coinsCollected = 0;
    this.diamondsCollected = 0;
    this.currentSpeed = this.baseSpeed * (this.ballConfig.speedBonus || 1.0);

    this.obstacles = [];
    this.pickups = [];
    this.particles = [];
    this.shootingStars = [];
    this.nextObstacleZ = 900;
    this.nextPickupZ = 700;
  }

  // --- CONTROLS INPUT ---
  public moveLeft() {
    if (!this.isRunning || this.isPaused) return;
    if (this.currentLane > -1) {
      this.currentLane--;
      this.targetX = this.currentLane * this.LANE_WIDTH;
      soundManager.playLaneSwitch();
    }
  }

  public moveRight() {
    if (!this.isRunning || this.isPaused) return;
    if (this.currentLane < 1) {
      this.currentLane++;
      this.targetX = this.currentLane * this.LANE_WIDTH;
      soundManager.playLaneSwitch();
    }
  }

  public jump() {
    if (!this.isRunning || this.isPaused) return;
    if (this.isGrounded) {
      this.playerVy = 720; // Upward jump velocity
      this.isGrounded = false;
      this.isDucking = false;
      soundManager.playJump();
      this.createJumpParticles();
    }
  }

  public duck() {
    if (!this.isRunning || this.isPaused) return;
    if (!this.isGrounded) {
      // Fast fall if mid-air
      this.playerVy = -1200;
    }
    this.isDucking = true;
    this.duckTimer = 0.65; // Seconds duration
    soundManager.playDuck();
  }

  // --- GAME LOOP ---
  private loop = (now: number) => {
    if (!this.isRunning) return;

    const dt = Math.min((now - this.lastTime) / 1000, 0.1); // Cap delta time
    this.lastTime = now;

    if (!this.isPaused) {
      this.update(dt);
      this.render();
    }

    this.animFrameId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    // 1. Advance Speed & Distance (Subway Surfers speed curve - grows dynamically as score rises)
    const speedBoost = Math.min(650, Math.floor(this.score * 0.22));
    this.currentSpeed = (this.baseSpeed + speedBoost) * (this.ballConfig.speedBonus || 1.0);

    const zDelta = this.currentSpeed * dt;
    this.distance += zDelta * 0.05;
    this.score = Math.floor(this.distance + this.coinsCollected * 10 + this.diamondsCollected * 500);

    // 2. Interpolate Player X
    const moveStep = dt * 18 * this.sensitivity;
    this.playerX += (this.targetX - this.playerX) * Math.min(moveStep, 1.0);

    // 3. Player Jump & Gravity Physics
    if (!this.isGrounded) {
      this.playerY += this.playerVy * dt;
      this.playerVy -= 2100 * dt; // Gravity
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.isGrounded = true;
      }
    }

    // 4. Duck Timer
    if (this.isDucking) {
      this.duckTimer -= dt;
      if (this.duckTimer <= 0) {
        this.isDucking = false;
      }
    }

    // 5. Magnet & Double Coins Timers
    if (this.magnetTimer > 0) {
      this.magnetTimer -= dt;
    }
    if (this.doubleCoinsTimer > 0) {
      this.doubleCoinsTimer -= dt;
    }

    // 6. Ball Rotation Spin
    this.ballRotationAngle += dt * (this.currentSpeed * 0.015);

    // 7. Spawn Obstacles & Pickups
    this.spawnEntities(zDelta);

    // 8. Update Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z -= zDelta;

      if (obs.type === 'asteroid_moving' && obs.vx) {
        obs.xOffset = (obs.xOffset || 0) + obs.vx * dt;
        if (obs.xOffset > 180 || obs.xOffset < -180) obs.vx *= -1;
      }

      // Check Collision
      if (obs.z > this.PLAYER_Z - 35 && obs.z < this.PLAYER_Z + 35) {
        if (this.checkObstacleCollision(obs)) {
          if (this.shieldActive) {
            // Shield absorbs crash
            this.shieldActive = false;
            soundManager.playPowerup();
            this.createExplosion(this.playerX, this.playerY + 30, '#38bdf8');
            this.obstacles.splice(i, 1);
            continue;
          } else {
            // Crash Game Over
            this.handleCrash();
            return;
          }
        }
      }

      // Remove passed obstacles
      if (obs.z < 0) {
        this.obstacles.splice(i, 1);
      }
    }

    // 9. Update Pickups & Magnet Attract
    const magnetRange = (this.ballConfig.magnetBonus || 1.0) * (this.magnetTimer > 0 ? 380 : 0);
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.z -= zDelta;

      const pX = p.lane * this.LANE_WIDTH;
      const pY = p.yOffset;

      // Magnet pulls coins/diamonds toward player
      if (magnetRange > 0 && p.z < 700 && p.z > 0) {
        const dx = this.playerX - pX;
        const dz = this.PLAYER_Z - p.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < magnetRange) {
          p.lane += (this.playerX - pX) * dt * 0.012;
        }
      }

      // Collision Check with Player
      if (p.z > this.PLAYER_Z - 45 && p.z < this.PLAYER_Z + 45 && !p.collected) {
        const laneDist = Math.abs(pX - this.playerX);
        const yDist = Math.abs(pY - this.playerY);

        if (laneDist < 80 && yDist < 90) {
          p.collected = true;
          this.handlePickupCollect(p);
          this.pickups.splice(i, 1);
          continue;
        }
      }

      if (p.z < 0) {
        this.pickups.splice(i, 1);
      }
    }

    // 10. Update Trail Particles & Shooting Stars
    this.updateParticles(dt);
    this.updateShootingStars(dt);

    // Emit ball trail
    if (Math.random() < 0.6) {
      this.createTrailParticle();
    }

    // Report stats
    this.onStatsUpdate({
      score: this.score,
      distance: Math.floor(this.distance),
      coinsCollected: this.coinsCollected,
      diamondsCollected: this.diamondsCollected,
      isNewHighScore: false,
      speed: Math.floor(this.currentSpeed),
      activeShield: this.shieldActive,
      magnetTimer: Math.max(0, this.magnetTimer),
      magnetMaxDuration: this.magnetMaxDuration,
      doubleCoinsTimer: Math.max(0, this.doubleCoinsTimer),
      doubleCoinsMaxDuration: this.doubleCoinsMaxDuration,
      multiplier: this.doubleCoinsTimer > 0 ? 2.0 : 1.0,
    });
  }

  // --- SPAWNING LOGIC ---
  private spawnEntities(zDelta: number) {
    this.nextObstacleZ -= zDelta;
    this.nextPickupZ -= zDelta;

    if (this.nextObstacleZ <= 0) {
      this.spawnObstaclePattern();
      // Spacious obstacle gaps so player has plenty of room to dodge and navigate
      const minGap = Math.max(1100, 1600 - Math.floor(this.score * 0.12));
      const variableGap = Math.max(400, 800 - Math.floor(this.score * 0.08));
      this.nextObstacleZ = minGap + Math.random() * variableGap;
    }

    if (this.nextPickupZ <= 0) {
      this.spawnPickupPattern();
      this.nextPickupZ = 220 + Math.random() * 220;
    }
  }

  private spawnObstaclePattern() {
    const r = Math.random();
    const lanes = [-1, 0, 1];
    const freeLane = lanes[Math.floor(Math.random() * lanes.length)];

    // Escalating pattern complexity based on current score
    if (this.score < 250) {
      // Early game: simple low hurdles or pylons only
      const lane = lanes[Math.floor(Math.random() * lanes.length)];
      if (r < 0.6) {
        this.obstacles.push({ id: `obs_${Date.now()}_1`, type: 'wall_low', lane, z: this.MAX_Z });
      } else {
        this.obstacles.push({ id: `obs_${Date.now()}_p`, type: 'pylon_full', lane, z: this.MAX_Z });
      }
    } else if (this.score < 800) {
      // Mid-early game: introduce high laser barriers
      const lane = lanes[Math.floor(Math.random() * lanes.length)];
      if (r < 0.4) {
        this.obstacles.push({ id: `obs_${Date.now()}_1`, type: 'wall_low', lane, z: this.MAX_Z });
      } else if (r < 0.75) {
        this.obstacles.push({ id: `obs_${Date.now()}_2`, type: 'wall_high', lane, z: this.MAX_Z });
      } else {
        this.obstacles.push({ id: `obs_${Date.now()}_p`, type: 'pylon_full', lane, z: this.MAX_Z });
      }
    } else {
      // Higher score (Subway Surfers challenge!): double lane pylon blocks, moving asteroids, high/low sequences
      if (r < 0.3) {
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        this.obstacles.push({ id: `obs_${Date.now()}_1`, type: 'wall_low', lane, z: this.MAX_Z });
      } else if (r < 0.55) {
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        this.obstacles.push({ id: `obs_${Date.now()}_2`, type: 'wall_high', lane, z: this.MAX_Z });
      } else if (r < 0.8) {
        // Two Lanes Blocked with Pylons (leaving 1 escape lane)
        lanes.forEach((l) => {
          if (l !== freeLane) {
            this.obstacles.push({ id: `obs_${Date.now()}_${l}`, type: 'pylon_full', lane: l, z: this.MAX_Z });
          }
        });
      } else {
        // Moving Space Asteroid
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        this.obstacles.push({
          id: `obs_${Date.now()}_ast`,
          type: 'asteroid_moving',
          lane,
          z: this.MAX_Z,
          xOffset: 0,
          vx: (Math.random() > 0.5 ? 1 : -1) * (100 + Math.min(100, Math.floor(this.score * 0.05))),
        });
      }
    }
  }

  private spawnPickupPattern() {
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const rand = Math.random();

    if (rand < 0.6) {
      // Coin Line (4 coins in a row)
      for (let i = 0; i < 4; i++) {
        this.pickups.push({
          id: `coin_${Date.now()}_${i}`,
          type: 'coin',
          lane,
          z: this.MAX_Z + i * 90,
          yOffset: 0,
        });
      }
    } else if (rand < 0.8) {
      // Coin Arc (Requires Jump!)
      for (let i = 0; i < 5; i++) {
        const height = Math.sin((i / 4) * Math.PI) * 110;
        this.pickups.push({
          id: `coin_arc_${Date.now()}_${i}`,
          type: 'coin',
          lane,
          z: this.MAX_Z + i * 80,
          yOffset: height,
        });
      }
    } else if (rand < 0.93) {
      // Diamond Pickup
      this.pickups.push({
        id: `diamond_${Date.now()}`,
        type: 'diamond',
        lane,
        z: this.MAX_Z,
        yOffset: 20,
      });
    } else {
      // Shield or Magnet Powerup
      const powerType = Math.random() > 0.5 ? 'shield' : 'magnet';
      this.pickups.push({
        id: `power_${Date.now()}`,
        type: powerType,
        lane,
        z: this.MAX_Z,
        yOffset: 30,
      });
    }
  }

  private checkObstacleCollision(obs: Obstacle): boolean {
    const obsX = obs.lane * this.LANE_WIDTH + (obs.xOffset || 0);
    const laneDist = Math.abs(obsX - this.playerX);

    if (laneDist > 55) return false;

    if (obs.type === 'wall_low') {
      // Must jump higher than 60px
      return this.playerY < 60;
    } else if (obs.type === 'wall_high') {
      // Must duck lower or stay down
      return !this.isDucking && this.playerY < 20;
    } else if (obs.type === 'pylon_full' || obs.type === 'asteroid_moving') {
      // Direct collision if in same lane regardless of jump/duck
      return true;
    }
    return false;
  }

  private handlePickupCollect(p: Pickup) {
    const pX = p.lane * this.LANE_WIDTH;
    const pY = p.yOffset;

    if (p.type === 'coin') {
      const reward = this.doubleCoinsTimer > 0 ? 2 : 1;
      this.coinsCollected += reward;
      soundManager.playCoin();
      this.createExplosion(pX, pY + 20, '#f59e0b', 8);
    } else if (p.type === 'diamond') {
      this.diamondsCollected++;
      soundManager.playDiamond();
      this.createExplosion(pX, pY + 30, '#a855f7', 16);
    } else if (p.type === 'shield') {
      this.shieldActive = true;
      soundManager.playPowerup();
      this.createExplosion(pX, pY + 30, '#38bdf8', 20);
    } else if (p.type === 'magnet') {
      this.activateMagnet(12.0);
      soundManager.playPowerup();
      this.createExplosion(pX, pY + 30, '#10b981', 20);
    }
  }

  private handleCrash() {
    this.isRunning = false;
    soundManager.playCrash();
    this.createExplosion(this.playerX, this.playerY + 30, this.ballConfig.primaryColor, 40);

    // Final Render step to show crash explosion
    this.render();

    setTimeout(() => {
      this.onGameOver({
        score: this.score,
        distance: Math.floor(this.distance),
        coinsCollected: this.coinsCollected,
        diamondsCollected: this.diamondsCollected,
        isNewHighScore: false,
        speed: Math.floor(this.currentSpeed),
        activeShield: false,
        magnetTimer: 0,
        multiplier: 1.0,
      });
    }, 400);
  }

  public revivePlayer() {
    this.isRunning = true;
    this.isPaused = false;
    this.shieldActive = true; // 3-second temporary shield protection
    // Clear all obstacles in front of player
    this.obstacles = this.obstacles.filter((obs) => obs.z > 800);
    this.createExplosion(this.playerX, this.playerY + 30, '#38bdf8', 35);
    soundManager.playPowerup();
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  }

  public enableStartingShield() {
    this.shieldActive = true;
  }

  public activateShield() {
    this.shieldActive = true;
    soundManager.playPowerup();
    this.createExplosion(this.playerX, this.playerY + 30, '#38bdf8', 25);
  }

  public activateMagnet(duration = 15.0) {
    this.magnetTimer = duration;
    this.magnetMaxDuration = duration;
    soundManager.playPowerup();
    this.createExplosion(this.playerX, this.playerY + 30, '#10b981', 25);
  }

  public activateDoubleCoins(duration = 15.0) {
    this.doubleCoinsTimer = duration;
    this.doubleCoinsMaxDuration = duration;
    soundManager.playPowerup();
    this.createExplosion(this.playerX, this.playerY + 30, '#f59e0b', 25);
  }

  // --- PARTICLES & EFFECTS ---
  private createTrailParticle() {
    if (this.particles.length > 35) return; // Cap particle buffer for smooth performance

    this.particles.push({
      x: this.playerX + (Math.random() - 0.5) * 20,
      y: this.playerY + 15 + (Math.random() - 0.5) * 10,
      z: this.PLAYER_Z - 10,
      vx: (Math.random() - 0.5) * 30,
      vy: Math.random() * 20 + 10,
      vz: -this.currentSpeed * 0.2,
      size: Math.random() * 5 + 2,
      color: Math.random() > 0.5 ? this.ballConfig.primaryColor : this.ballConfig.glowColor,
      alpha: 1.0,
      life: 0,
      maxLife: 0.35 + Math.random() * 0.25,
      shape: this.ballConfig.trailParticle as any,
    });
  }

  private createJumpParticles() {
    for (let i = 0; i < 15; i++) {
      this.particles.push({
        x: this.playerX + (Math.random() - 0.5) * 30,
        y: 5,
        z: this.PLAYER_Z,
        vx: (Math.random() - 0.5) * 80,
        vy: Math.random() * 40,
        vz: (Math.random() - 0.5) * 50,
        size: Math.random() * 5 + 2,
        color: this.ballConfig.secondaryColor,
        alpha: 1.0,
        life: 0,
        maxLife: 0.3,
      });
    }
  }

  private createExplosion(x: number, y: number, color: string, count = 25) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 200 + 50;
      this.particles.push({
        x,
        y,
        z: this.PLAYER_Z,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        vz: (Math.random() - 0.5) * 100,
        size: Math.random() * 8 + 3,
        color,
        alpha: 1.0,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.3,
        shape: Math.random() > 0.5 ? 'spark' : 'star',
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateShootingStars(dt: number) {
    if (Math.random() < 0.03 && this.shootingStars.length < 3) {
      this.shootingStars.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * (this.canvas.height * 0.4),
        length: Math.random() * 80 + 40,
        speed: Math.random() * 600 + 400,
        angle: Math.PI / 4 + (Math.random() - 0.5) * 0.2,
        alpha: 1.0,
        life: 0,
      });
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const ss = this.shootingStars[i];
      ss.life += dt;
      ss.x += Math.cos(ss.angle) * ss.speed * dt;
      ss.y += Math.sin(ss.angle) * ss.speed * dt;
      ss.alpha = Math.max(0, 1 - ss.life / 0.8);

      if (ss.life >= 0.8) {
        this.shootingStars.splice(i, 1);
      }
    }
  }

  // --- RENDERING PIPELINE ---
  public render() {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const horizonY = height * this.HORIZON_RATIO;
    const centerX = width / 2;

    // 1. Galactic Deep Space Background Gradient
    const bgGrad = this.ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#030712'); // Slate 950
    bgGrad.addColorStop(0.35, '#0f172a'); // Slate 900
    bgGrad.addColorStop(0.7, '#1e1b4b'); // Indigo 950
    bgGrad.addColorStop(1, '#020617');
    this.ctx.fillStyle = bgGrad;
    this.ctx.fillRect(0, 0, width, height);

    // 2. Render Starfield & Nebulae
    this.renderBackgroundElements(width, height, horizonY);

    // 3. Render 3D Perspective Highway Track & Grid
    this.renderHighway(centerX, horizonY, width, height);

    // 4. Project & Render Entities (Sorted Far to Near by Z depth)
    const renderQueue: Array<{ z: number; render: () => void }> = [];

    // Obstacles
    this.obstacles.forEach((obs) => {
      renderQueue.push({
        z: obs.z,
        render: () => this.drawObstacle(obs, centerX, horizonY),
      });
    });

    // Pickups
    this.pickups.forEach((p) => {
      renderQueue.push({
        z: p.z,
        render: () => this.drawPickup(p, centerX, horizonY),
      });
    });

    // Player Ball
    renderQueue.push({
      z: this.PLAYER_Z,
      render: () => this.drawPlayerBall(centerX, horizonY),
    });

    // Sort far to near (largest Z to smallest Z)
    renderQueue.sort((a, b) => b.z - a.z);

    // Draw all queued world objects
    renderQueue.forEach((item) => item.render());

    // 5. Render Trail Particles & Foreground Visuals
    this.drawParticles(centerX, horizonY);
  }

  private renderBackgroundElements(width: number, height: number, horizonY: number) {
    // Stars
    this.stars.forEach((s) => {
      s.alpha += (Math.random() - 0.5) * s.twinkleSpeed;
      s.alpha = Math.max(0.1, Math.min(1.0, s.alpha));

      this.ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
      this.ctx.beginPath();
      this.ctx.arc(s.x * width, s.y * height, s.size, 0, Math.PI * 2);
      this.ctx.fill();
    });

    // Shooting Stars
    this.shootingStars.forEach((ss) => {
      this.ctx.strokeStyle = `rgba(168, 85, 247, ${ss.alpha})`;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(ss.x, ss.y);
      this.ctx.lineTo(
        ss.x - Math.cos(ss.angle) * ss.length,
        ss.y - Math.sin(ss.angle) * ss.length
      );
      this.ctx.stroke();
    });

    // Distant Glowing Horizon Glow Line
    const horizonGrad = this.ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + 20);
    horizonGrad.addColorStop(0, 'rgba(168, 85, 247, 0.6)'); // Purple glow
    horizonGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.8)'); // Cyan glow
    horizonGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    this.ctx.fillStyle = horizonGrad;
    this.ctx.fillRect(0, horizonY - 15, width, 30);
  }

  private renderHighway(centerX: number, horizonY: number, width: number, height: number) {
    const fov = 350;
    const maxZ = this.MAX_Z;

    // Track width at closest Z=0 vs horizon Z=MAX_Z
    const getScreenCoords = (worldX: number, z: number) => {
      const scale = fov / (fov + z);
      return {
        x: centerX + worldX * scale,
        y: horizonY + (height - horizonY) * scale,
        scale,
      };
    };

    // Main Highway Floor Polygon
    const pFarLeft = getScreenCoords(-this.LANE_WIDTH * 1.8, maxZ);
    const pFarRight = getScreenCoords(this.LANE_WIDTH * 1.8, maxZ);
    const pNearLeft = getScreenCoords(-this.LANE_WIDTH * 1.8, 0);
    const pNearRight = getScreenCoords(this.LANE_WIDTH * 1.8, 0);

    const highwayGrad = this.ctx.createLinearGradient(0, horizonY, 0, height);
    highwayGrad.addColorStop(0, '#0f172a');
    highwayGrad.addColorStop(0.5, '#1e1b4b');
    highwayGrad.addColorStop(1, '#020617');

    this.ctx.fillStyle = highwayGrad;
    this.ctx.beginPath();
    this.ctx.moveTo(pFarLeft.x, pFarLeft.y);
    this.ctx.lineTo(pFarRight.x, pFarRight.y);
    this.ctx.lineTo(pNearRight.x, pNearRight.y);
    this.ctx.lineTo(pNearLeft.x, pNearLeft.y);
    this.ctx.closePath();
    this.ctx.fill();

    // Side Neon Guardrails
    this.ctx.strokeStyle = '#a855f7';
    this.ctx.lineWidth = 4;
    this.ctx.shadowColor = '#c084fc';
    this.ctx.shadowBlur = 12;

    this.ctx.beginPath();
    this.ctx.moveTo(pFarLeft.x, pFarLeft.y);
    this.ctx.lineTo(pNearLeft.x, pNearLeft.y);
    this.ctx.moveTo(pFarRight.x, pFarRight.y);
    this.ctx.lineTo(pNearRight.x, pNearRight.y);
    this.ctx.stroke();

    this.ctx.shadowBlur = 0;

    // Lane Dividers
    const laneDivs = [-0.5, 0.5];
    this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([15, 15]);

    laneDivs.forEach((div) => {
      const p1 = getScreenCoords(div * this.LANE_WIDTH * 2, maxZ);
      const p2 = getScreenCoords(div * this.LANE_WIDTH * 2, 0);
      this.ctx.beginPath();
      this.ctx.moveTo(p1.x, p1.y);
      this.ctx.lineTo(p2.x, p2.y);
      this.ctx.stroke();
    });

    this.ctx.setLineDash([]);

    // Moving Grid Lines (speed illusion)
    const gridSpacing = 120;
    const offsetZ = (this.distance * 20) % gridSpacing;

    this.ctx.strokeStyle = 'rgba(168, 85, 247, 0.25)';
    this.ctx.lineWidth = 1;

    for (let z = gridSpacing - offsetZ; z < maxZ; z += gridSpacing) {
      const pL = getScreenCoords(-this.LANE_WIDTH * 1.8, z);
      const pR = getScreenCoords(this.LANE_WIDTH * 1.8, z);
      this.ctx.beginPath();
      this.ctx.moveTo(pL.x, pL.y);
      this.ctx.lineTo(pR.x, pR.y);
      this.ctx.stroke();
    }
  }

  // --- ENTITY DRAWING ---
  private project3D(worldX: number, worldY: number, z: number, centerX: number, horizonY: number) {
    const fov = 350;
    const scale = fov / (fov + z);
    const screenX = centerX + worldX * scale;
    const screenY = horizonY + (this.canvas.height - horizonY) * scale - worldY * scale;
    return { x: screenX, y: screenY, scale };
  }

  private drawPlayerBall(centerX: number, horizonY: number) {
    const p = this.project3D(this.playerX, this.playerY, this.PLAYER_Z, centerX, horizonY);
    let radius = 32 * p.scale;

    // Squish factor if ducking
    let scaleX = 1.0;
    let scaleY = 1.0;
    if (this.isDucking) {
      scaleY = 0.5;
      scaleX = 1.4;
    }

    this.ctx.save();
    this.ctx.translate(p.x, p.y - radius * scaleY);
    this.ctx.scale(scaleX, scaleY);

    // Ball Drop Shadow on track
    this.ctx.save();
    this.ctx.scale(1 / scaleX, 1 / scaleY);
    this.ctx.fillStyle = 'rgba(0,0,0,0.45)';
    this.ctx.beginPath();
    this.ctx.ellipse(0, radius * scaleY, radius * 1.1, radius * 0.4, 0, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();

    // Glow Effect around Ball
    this.ctx.shadowColor = this.ballConfig.glowColor;
    this.ctx.shadowBlur = 20;

    // Outer Sphere Fill Gradient
    const ballGrad = this.ctx.createRadialGradient(
      -radius * 0.3,
      -radius * 0.3,
      radius * 0.1,
      0,
      0,
      radius
    );
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.3, this.ballConfig.primaryColor);
    ballGrad.addColorStop(0.85, this.ballConfig.secondaryColor);
    ballGrad.addColorStop(1, '#000000');

    this.ctx.fillStyle = ballGrad;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius, 0, Math.PI * 2);
    this.ctx.fill();

    // Rolling Grid Pattern / Texture Overlay
    this.ctx.rotate(this.ballRotationAngle);
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    this.ctx.lineWidth = 2 * p.scale;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius * 0.7, 0, Math.PI);
    this.ctx.moveTo(-radius * 0.8, 0);
    this.ctx.lineTo(radius * 0.8, 0);
    this.ctx.stroke();

    this.ctx.restore();

    // Shield Aura
    if (this.shieldActive) {
      this.ctx.save();
      this.ctx.strokeStyle = '#38bdf8';
      this.ctx.lineWidth = 3;
      this.ctx.shadowColor = '#38bdf8';
      this.ctx.shadowBlur = 15;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y - radius, radius * 1.5, 0, Math.PI * 2);
      this.ctx.stroke();
      this.ctx.restore();
    }
  }

  private drawObstacle(obs: Obstacle, centerX: number, horizonY: number) {
    const posX = obs.lane * this.LANE_WIDTH + (obs.xOffset || 0);
    const p = this.project3D(posX, 0, obs.z, centerX, horizonY);

    if (obs.type === 'wall_low') {
      // Low Cyber Hurdle
      const w = 150 * p.scale;
      const h = 45 * p.scale;

      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillRect(p.x - w / 2, p.y - h, w, h);

      this.ctx.strokeStyle = '#fef08a';
      this.ctx.lineWidth = 3 * p.scale;
      this.ctx.strokeRect(p.x - w / 2, p.y - h, w, h);

      // Yellow hazard stripes overlay
      this.ctx.fillStyle = '#fef08a';
      for (let s = -w / 2 + 10 * p.scale; s < w / 2 - 10 * p.scale; s += 25 * p.scale) {
        this.ctx.fillRect(p.x + s, p.y - h + 5 * p.scale, 8 * p.scale, h - 10 * p.scale);
      }
    } else if (obs.type === 'wall_high') {
      // High Floating Laser Barrier
      const w = 160 * p.scale;
      const h = 55 * p.scale;
      const pHigh = this.project3D(posX, 75, obs.z, centerX, horizonY);

      this.ctx.fillStyle = 'rgba(236, 72, 153, 0.9)'; // Pink neon laser
      this.ctx.fillRect(pHigh.x - w / 2, pHigh.y - h, w, h);

      // High Laser Accent Core Line
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(pHigh.x - w / 2 + 5 * p.scale, pHigh.y - h / 2 - 2 * p.scale, w - 10 * p.scale, 4 * p.scale);

      // Support Posts
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillRect(pHigh.x - w / 2, pHigh.y, 10 * p.scale, p.y - pHigh.y);
      this.ctx.fillRect(pHigh.x + w / 2 - 10 * p.scale, pHigh.y, 10 * p.scale, p.y - pHigh.y);
    } else if (obs.type === 'pylon_full') {
      // Tall Space Pylon
      const w = 90 * p.scale;
      const h = 190 * p.scale;

      this.ctx.fillStyle = '#1e293b';
      this.ctx.fillRect(p.x - w / 2, p.y - h, w, h);

      this.ctx.strokeStyle = '#f59e0b';
      this.ctx.lineWidth = 3 * p.scale;
      this.ctx.strokeRect(p.x - w / 2, p.y - h, w, h);
    } else if (obs.type === 'asteroid_moving') {
      // Moving Space Asteroid
      const r = 50 * p.scale;
      this.ctx.fillStyle = '#64748b';

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y - r, r, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.strokeStyle = '#c084fc';
      this.ctx.lineWidth = 3 * p.scale;
      this.ctx.stroke();
    }
  }

  private drawPickup(p: Pickup, centerX: number, horizonY: number) {
    const posX = p.lane * this.LANE_WIDTH;
    const proj = this.project3D(posX, p.yOffset, p.z, centerX, horizonY);

    if (p.type === 'coin') {
      const r = 18 * proj.scale;
      this.ctx.save();
      this.ctx.translate(proj.x, proj.y - r);

      this.ctx.fillStyle = '#fbbf24';
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, r, r * 0.8, 0, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#fef08a';
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, r * 0.5, r * 0.4, 0, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.restore();
    } else if (p.type === 'diamond') {
      const r = 22 * proj.scale;
      this.ctx.save();
      this.ctx.translate(proj.x, proj.y - r);

      this.ctx.fillStyle = '#a855f7';
      this.ctx.beginPath();
      this.ctx.moveTo(0, -r);
      this.ctx.lineTo(r * 0.8, 0);
      this.ctx.lineTo(0, r);
      this.ctx.lineTo(-r * 0.8, 0);
      this.ctx.closePath();
      this.ctx.fill();

      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 2 * proj.scale;
      this.ctx.stroke();

      this.ctx.restore();
    } else if (p.type === 'shield' || p.type === 'magnet') {
      const r = 24 * proj.scale;
      this.ctx.save();
      this.ctx.translate(proj.x, proj.y - r);

      this.ctx.fillStyle = p.type === 'shield' ? '#0284c7' : '#10b981';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, r, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = `bold ${Math.max(10, 14 * proj.scale)}px sans-serif`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText(p.type === 'shield' ? '🛡️' : '🧲', 0, 5 * proj.scale);

      this.ctx.restore();
    }
  }

  private drawParticles(centerX: number, horizonY: number) {
    this.particles.forEach((p) => {
      const proj = this.project3D(p.x, p.y, p.z, centerX, horizonY);
      const size = p.size * proj.scale;

      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.alpha;
      this.ctx.beginPath();
      this.ctx.arc(proj.x, proj.y, Math.max(1, size), 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.globalAlpha = 1.0;
  }
}
