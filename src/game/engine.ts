import { sound } from './audio';
import { LEVELS, VIRTUAL_H, VIRTUAL_W } from './levels';
import {
  drawBlock,
  drawCoin,
  drawDecoration,
  drawEnemy,
  drawHazard,
  drawHeartPickup,
  drawParticlesAndTexts,
  drawPlatform,
  drawPlayer,
  drawProjectile,
  drawSkyAndBackdrop,
} from './sprites';
import {
  Block,
  Coin,
  Enemy,
  FloatingText,
  GameState,
  HeartPickup,
  HudSnapshot,
  InputState,
  LevelDefinition,
  Particle,
  Platform,
  Player,
  Projectile,
} from './types';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class GameEngine {
  public state: GameState = 'TITLE_MENU';
  public stageIndex = 0;
  public score = 0;
  public coinsCount = 0;

  private level!: LevelDefinition;
  private platforms: Platform[] = [];
  private blocks: Block[] = [];
  private coins: Coin[] = [];
  private hearts: HeartPickup[] = [];
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];

  public player!: Player;
  private viewW = VIRTUAL_W;
  private camX = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private elapsed = 0;
  private uidCounter = 0;

  private onStateChange: (state: GameState) => void;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private lastHudHash = '';

  constructor(
    onStateChange: (state: GameState) => void,
    onHudUpdate: (hud: HudSnapshot) => void
  ) {
    this.onStateChange = onStateChange;
    this.onHudUpdate = onHudUpdate;
    this.loadStage(0, true);
  }

  private nextId(prefix: string): string {
    this.uidCounter += 1;
    return `${prefix}-${this.uidCounter}`;
  }

  public startNewGame() {
    this.score = 0;
    this.coinsCount = 0;
    this.loadStage(0, true);
    this.setState('PLAYING');
  }

  public restartCurrentStage() {
    this.loadStage(this.stageIndex, false);
    this.setState('PLAYING');
  }

  public nextStage() {
    if (this.stageIndex + 1 < LEVELS.length) {
      this.loadStage(this.stageIndex + 1, false);
      this.setState('PLAYING');
    } else {
      this.setState('VICTORY');
    }
  }

  public setViewSize(viewW: number) {
    this.viewW = Math.max(480, Math.min(1280, Math.round(viewW)));
  }

  public setState(newState: GameState) {
    this.state = newState;
    this.onStateChange(newState);
  }

  public loadStage(index: number, fullResetHp: boolean) {
    this.stageIndex = index;
    const def = LEVELS[index];
    this.level = def;

    const prevHp = this.player ? Math.max(3, this.player.hp) : 5;
    const hp = fullResetHp ? 5 : prevHp;

    this.player = {
      x: def.spawn.x,
      y: def.spawn.y,
      vx: 0,
      vy: 0,
      w: 24,
      h: 50,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      hp,
      maxHp: 5,
      invulnTimer: 0,
      attackTimer: 0,
      attackCooldown: 0,
      walkCycle: 0,
      squashX: 1,
      squashY: 1,
      jumpSpin: 0,
      attackCombo: 0,
    };

    this.platforms = def.platforms.map((p) => ({
      ...p,
      originX: p.x,
      originY: p.y,
      prevX: p.x,
      prevY: p.y,
    }));

    this.blocks = def.blocks.map((b) => ({
      ...b,
      bumpOffset: 0,
      bumpVel: 0,
      broken: false,
    }));

    this.coins = def.coins.map((c, idx) => ({
      ...c,
      vy: 0,
      bobOffset: idx * 0.7,
      collected: false,
    }));

    this.hearts = [];

    this.enemies = def.enemies.map((e) => ({
      ...e,
      vx: e.kind === 'skeleton_captain' ? 58 : 48,
      vy: 0,
      facing: -1,
      walkCycle: 0,
      attackTimer: 0,
      attackCooldown: 0.6,
      windupTimer: 0,
      hurtTimer: 0,
      dead: false,
      deathTimer: 0,
    }));

    this.projectiles = [];
    this.particles = [];
    this.texts = [];
    this.camX = Math.max(0, this.player.x - this.viewW * 0.3);
    this.shakeTimer = 0;
    this.emitHud(true);
  }

  private emitHud(force = false) {
    const enemiesRemaining = this.enemies.filter((e) => !e.dead).length;
    const hash = `${this.player.hp}|${this.coinsCount}|${this.score}|${this.stageIndex}|${enemiesRemaining}`;
    if (!force && hash === this.lastHudHash) return;
    this.lastHudHash = hash;

    this.onHudUpdate({
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      coins: this.coinsCount,
      score: this.score,
      stageIndex: this.stageIndex,
      stageTotal: LEVELS.length,
      stageName: this.level.name,
      enemiesRemaining,
    });
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 130,
    gravity = 420
  ) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 40,
        size: 3 + Math.floor(Math.random() * 3),
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity,
      });
    }
  }

  private addText(x: number, y: number, text: string, color: string) {
    this.texts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 0.75,
      maxLife: 0.75,
    });
  }

  private triggerShake(intensity: number, duration: number) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  public update(dt: number, input: InputState) {
    // Clamp dt to prevent tunneling during tab switches
    const step = Math.min(dt, 0.035);
    this.elapsed += step;

    // Gentle camera drift on title screen so world feels alive immediately
    if (this.state === 'TITLE_MENU') {
      this.camX = 20 + Math.sin(this.elapsed * 0.35) * 20;
      return;
    }

    if (this.state !== 'PLAYING') {
      return;
    }

    this.updatePlatforms(step);
    this.updateBlocks(step);
    this.updatePlayer(step, input);
    this.updateEnemies(step);
    this.updateProjectiles(step);
    this.updateCollectibles(step);
    this.updateEffects(step);
    this.updateCamera(step);
    this.emitHud(false);
  }

  private updatePlatforms(dt: number) {
    for (const p of this.platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      if (p.style === 'moving_stone' && p.moveRange && p.moveSpeed) {
        const offset = Math.sin(this.elapsed * p.moveSpeed) * p.moveRange;
        if (p.moveAxis === 'x') {
          p.x = (p.originX ?? p.x) + offset;
        } else {
          p.y = (p.originY ?? p.y) + offset;
        }
      }
    }
  }

  private updateBlocks(dt: number) {
    for (const b of this.blocks) {
      if (b.broken) continue;
      if (b.bumpOffset !== 0 || b.bumpVel !== 0) {
        b.bumpOffset += b.bumpVel * dt;
        b.bumpVel += 900 * dt;
        if (b.bumpOffset >= 0) {
          b.bumpOffset = 0;
          b.bumpVel = 0;
        }
      }
    }
  }

  private getSolids(): Rect[] {
    const solids: Rect[] = [];
    for (const p of this.platforms) {
      solids.push({ x: p.x, y: p.y, w: p.w, h: p.h });
    }
    for (const b of this.blocks) {
      if (!b.broken) {
        solids.push({ x: b.x, y: b.y, w: b.w, h: b.h });
      }
    }
    return solids;
  }

  private updatePlayer(dt: number, input: InputState) {
    const p = this.player;

    // Timers
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
    if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);

    // Squash & stretch recovery
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 16);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 16);

    // Horizontal movement
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const maxSpeed = 248;
    const accel = p.onGround ? 1950 : 1350;
    const friction = p.onGround ? 1850 : 420;

    if (moveDir !== 0) {
      p.facing = moveDir > 0 ? 1 : -1;
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > maxSpeed) {
        p.vx = Math.sign(p.vx) * maxSpeed;
      }
    } else {
      if (Math.abs(p.vx) <= friction * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * friction * dt;
      }
    }

    // Attack input
    if (input.attackPressed && p.attackCooldown <= 0) {
      p.attackTimer = 0.28;
      p.attackCooldown = 0.26;
      p.attackCombo = (p.attackCombo + 1) % 3;
      p.vx += p.facing * 62;
      sound.slash();
      this.performSwordSlash();
    }

    // Coyote & jump buffer
    if (p.onGround) {
      p.coyoteTimer = 0.11;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      p.jumpBufferTimer = 0.12;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = -565;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.jumpSpin = 0;
      p.squashX = 0.82;
      p.squashY = 1.22;
      sound.jump();
      this.spawnParticles(p.x + p.w / 2, p.y + p.h, 6, '#dff7c8', 85, 200);
    }

    // Variable jump height when releasing jump early
    if (!input.jumpHeld && p.vy < -180) {
      p.vy *= Math.pow(0.25, dt * 10);
    }

    // Gravity
    p.vy = Math.min(820, p.vy + 1480 * dt);

    const solids = this.getSolids();

    // Move X & resolve
    p.x += p.vx * dt;
    if (p.x < 12) {
      p.x = 12;
      p.vx = 0;
    }
    if (p.x + p.w > this.level.width - 12) {
      p.x = this.level.width - 12 - p.w;
      p.vx = 0;
    }

    for (const s of solids) {
      if (rectsOverlap(p, s)) {
        if (p.vx > 0) {
          p.x = s.x - p.w;
        } else if (p.vx < 0) {
          p.x = s.x + s.w;
        }
        p.vx = 0;
      }
    }

    // Move Y & resolve
    const wasOnGround = p.onGround;
    p.onGround = false;
    p.y += p.vy * dt;

    let standingPlatform: Platform | null = null;

    for (const s of solids) {
      if (rectsOverlap(p, s)) {
        if (p.vy > 0) {
          p.y = s.y - p.h;
          if (!wasOnGround && p.vy > 220) {
            p.squashX = 1.2;
            p.squashY = 0.82;
            this.spawnParticles(p.x + p.w / 2, p.y + p.h, 5, '#bef264', 70, 220);
          }
          p.vy = 0;
          p.onGround = true;
          p.jumpSpin = 0;

          // Check if standing on moving platform
          for (const plat of this.platforms) {
            if (plat.style === 'moving_stone' && Math.abs(plat.y - s.y) < 1 && Math.abs(plat.x - s.x) < 1) {
              standingPlatform = plat;
            }
          }
        } else if (p.vy < 0) {
          p.y = s.y + s.h;
          p.vy = 0;
          // Check if hit a block from below
          this.checkBlockHitFromBelow(s);
        }
      }
    }

    // Carry player with moving platform
    if (standingPlatform && standingPlatform.prevX !== undefined && standingPlatform.prevY !== undefined) {
      p.x += standingPlatform.x - standingPlatform.prevX;
      p.y += standingPlatform.y - standingPlatform.prevY;
    }

    // Jump rotation & walk animation
    if (!p.onGround) {
      p.jumpSpin += dt * 11.2;
    } else {
      p.jumpSpin = 0;
      if (Math.abs(p.vx) > 18) {
        p.walkCycle += dt * (Math.abs(p.vx) * 0.065);
      }
    }

    // Sword slash active hitbox check
    if (p.attackTimer > 0.06) {
      this.performSwordSlash();
    }

    // Hazard spikes check
    for (const hz of this.level.hazards) {
      if (rectsOverlap(p, hz)) {
        this.damagePlayer(1, p.x < hz.x + hz.w / 2 ? -1 : 1);
      }
    }

    // Fall into chasm
    if (p.y > VIRTUAL_H + 80) {
      this.damagePlayer(2, 0);
      if (p.hp > 0) {
        // Respawn safely on nearest earlier platform
        const safePlat =
          this.platforms.find((pl) => pl.x <= p.x && pl.x + pl.w >= p.x && pl.style === 'grass_earth') ||
          this.platforms[0];
        p.x = Math.max(40, safePlat.x + 40);
        p.y = safePlat.y - p.h - 10;
        p.vx = 0;
        p.vy = 0;
      }
    }

    // Check Goal Flag Portal
    if (Math.abs(p.x + p.w / 2 - (this.level.goalX + 14)) < 34 && p.y + p.h >= this.level.goalY - 120) {
      sound.stageClear();
      this.score += 500 + p.hp * 100;
      this.emitHud(true);
      if (this.stageIndex + 1 >= LEVELS.length) {
        this.setState('VICTORY');
      } else {
        this.setState('STAGE_CLEAR');
      }
    }
  }

  private checkBlockHitFromBelow(solid: Rect) {
    const block = this.blocks.find(
      (b) => !b.broken && Math.abs(b.x - solid.x) < 1 && Math.abs(b.y - solid.y) < 1
    );
    if (!block) return;

    this.triggerBlock(block, true);
  }

  private triggerBlock(block: Block, fromBelow: boolean) {
    if (block.broken) return;

    if (block.kind === 'question') {
      sound.blockBump();
      block.bumpVel = -130;
      block.bumpOffset = -2;

      const hits = block.hitsLeft ?? 1;
      if (block.reward === 'heart') {
        this.hearts.push({
          id: this.nextId('heart'),
          x: block.x + block.w / 2,
          y: block.y - 16,
          vx: 55,
          vy: -190,
          collected: false,
        });
        this.spawnParticles(block.x + block.w / 2, block.y, 8, '#fda4af', 110, 260);
      } else {
        // Pop coin
        this.coinsCount += 1;
        this.score += 100;
        sound.coin();
        this.addText(block.x + block.w / 2, block.y - 14, '+1 COIN', '#fde047');
        this.spawnParticles(block.x + block.w / 2, block.y - 8, 8, '#fde047', 120, 300);
      }

      if (hits <= 1) {
        block.kind = 'used';
        block.hitsLeft = 0;
      } else {
        block.hitsLeft = hits - 1;
      }
    } else if (block.kind === 'brick') {
      if (fromBelow || this.player.attackTimer > 0) {
        block.broken = true;
        this.score += 25;
        sound.brickBreak();
        this.triggerShake(3, 0.12);
        this.spawnParticles(block.x + block.w / 2, block.y + block.h / 2, 12, '#b86234', 180, 520);
      }
    } else {
      block.bumpVel = -80;
      block.bumpOffset = -1;
      sound.blockBump();
    }
  }

  private performSwordSlash() {
    const p = this.player;
    const slashBox: Rect = {
      x: p.facing === 1 ? p.x + p.w - 4 : p.x - 38,
      y: p.y + 4,
      w: 42,
      h: 40,
    };

    for (const e of this.enemies) {
      if (e.dead || e.hurtTimer > 0.14) continue;
      if (rectsOverlap(slashBox, e)) {
        this.damageEnemy(e, 1, p.facing);
      }
    }

    // Sword can also shatter nearby bricks or ring ? blocks!
    for (const b of this.blocks) {
      if (b.broken) continue;
      if ((b.kind === 'question' || b.kind === 'brick') && rectsOverlap(slashBox, b)) {
        if (b.kind === 'question') {
          this.triggerBlock(b, false);
        }
      }
    }
  }

  private damageEnemy(e: Enemy, dmg: number, knockDir: number) {
    e.hp -= dmg;
    e.hurtTimer = 0.25;
    e.vx = knockDir * 115;
    e.windupTimer = 0;
    sound.hitEnemy();
    this.triggerShake(3.5, 0.12);
    this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 10, '#e5e0c8', 150, 380);
    this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 7, '#83dfff', 190, 320);
    this.addText(e.x + e.w / 2, e.y - 8, `-${dmg}`, '#fca5a5');

    if (e.hp <= 0) {
      e.dead = true;
      e.deathTimer = 0.35;
      sound.enemyDefeated();
      const pts = e.kind === 'skeleton_captain' ? 350 : 150;
      this.score += pts;
      this.addText(e.x + e.w / 2, e.y - 20, `+${pts}`, '#fde047');
      this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 16, '#dfd9bf', 200, 440);

      // Drop a shiny coin!
      this.coins.push({
        id: this.nextId('drop-coin'),
        x: e.x + e.w / 2,
        y: e.y + 12,
        vy: -220,
        bobOffset: 0,
        collected: false,
        poppedFromBlock: true,
      });
    }
  }

  private damagePlayer(dmg: number, knockDir: number) {
    const p = this.player;
    if (p.invulnTimer > 0 || this.state !== 'PLAYING') return;

    p.hp = Math.max(0, p.hp - dmg);
    p.invulnTimer = 1.1;
    p.vy = -260;
    if (knockDir !== 0) {
      p.vx = knockDir * 180;
    }
    sound.playerHurt();
    this.triggerShake(6, 0.22);
    this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 10, '#ef4444', 140, 350);
    this.addText(p.x + p.w / 2, p.y - 10, `-${dmg} HP`, '#ef4444');
    this.emitHud(true);

    if (p.hp <= 0) {
      this.setState('GAME_OVER');
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const solids = this.getSolids();

    for (const e of this.enemies) {
      if (e.dead) {
        e.deathTimer = Math.max(0, e.deathTimer - dt);
        continue;
      }

      if (e.hurtTimer > 0) {
        e.hurtTimer = Math.max(0, e.hurtTimer - dt);
        e.x += e.vx * dt;
        e.vx *= Math.pow(0.05, dt);
      } else {
        const dx = p.x + p.w / 2 - (e.x + e.w / 2);
        const dy = Math.abs(p.y - e.y);
        const dist = Math.abs(dx);

        if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
        if (e.attackTimer > 0) e.attackTimer = Math.max(0, e.attackTimer - dt);

        if (e.windupTimer > 0) {
          e.windupTimer -= dt;
          if (e.windupTimer <= 0) {
            e.attackTimer = 0.22;
            e.attackCooldown = e.kind === 'skeleton_archer' ? 1.65 : 1.05;

            if (e.kind === 'skeleton_archer') {
              this.projectiles.push({
                id: this.nextId('arrow'),
                x: e.x + (e.facing === 1 ? e.w : -12),
                y: e.y + 20,
                vx: e.facing * 240,
                vy: 0,
                w: 16,
                h: 6,
                fromPlayer: false,
                life: 2.4,
              });
            } else {
              // Melee sword strike check
              const strikeBox: Rect = {
                x: e.facing === 1 ? e.x + e.w - 4 : e.x - 28,
                y: e.y + 8,
                w: 32,
                h: 36,
              };
              if (rectsOverlap(strikeBox, p)) {
                this.damagePlayer(1, e.facing);
              }
            }
          }
        } else {
          // AI behavior: chase / shoot / patrol
          const baseSpeed = e.kind === 'skeleton_captain' ? 68 : e.kind === 'skeleton_archer' ? 35 : 52;

          if (e.kind === 'skeleton_archer' && dist < 340 && dy < 90) {
            e.facing = dx >= 0 ? 1 : -1;
            if (e.attackCooldown <= 0) {
              e.windupTimer = 0.38;
            }
          } else if (dist < 190 && dy < 70 && e.x >= e.patrolMinX && e.x <= e.patrolMaxX) {
            e.facing = dx >= 0 ? 1 : -1;
            if (dist < 42 && e.attackCooldown <= 0) {
              e.windupTimer = 0.28;
            } else if (dist >= 34) {
              e.x += e.facing * baseSpeed * 1.25 * dt;
              e.walkCycle += dt * 9;
            }
          } else {
            e.x += e.facing * baseSpeed * dt;
            e.walkCycle += dt * 7;
            if (e.x <= e.patrolMinX) {
              e.x = e.patrolMinX;
              e.facing = 1;
            } else if (e.x + e.w >= e.patrolMaxX) {
              e.x = e.patrolMaxX - e.w;
              e.facing = -1;
            }
          }
        }
      }

      // Gravity for enemy
      e.vy = Math.min(700, e.vy + 1400 * dt);
      e.y += e.vy * dt;
      for (const s of solids) {
        if (rectsOverlap(e, s) && e.vy > 0) {
          e.y = s.y - e.h;
          e.vy = 0;
        }
      }

      // Player stomp or body contact
      if (rectsOverlap(p, e) && !e.dead) {
        const playerBottomPrev = p.y + p.h - p.vy * dt;
        if (p.vy > 0 && playerBottomPrev <= e.y + 18) {
          // Stomp!
          p.vy = -440;
          p.squashX = 1.2;
          p.squashY = 0.8;
          this.damageEnemy(e, 1, p.facing);
        } else if (e.hurtTimer <= 0) {
          this.damagePlayer(1, p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1);
        }
      }
    }
  }

  private updateProjectiles(dt: number) {
    const solids = this.getSolids();
    for (const pr of this.projectiles) {
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (!pr.fromPlayer && rectsOverlap(pr, this.player)) {
        this.damagePlayer(1, pr.vx >= 0 ? 1 : -1);
        pr.life = 0;
        continue;
      }

      for (const s of solids) {
        if (rectsOverlap(pr, s)) {
          pr.life = 0;
          this.spawnParticles(pr.x, pr.y, 4, '#cbd5e1', 70, 200);
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
  }

  private updateCollectibles(dt: number) {
    const p = this.player;
    const solids = this.getSolids();

    for (const c of this.coins) {
      if (c.collected) continue;
      if (c.poppedFromBlock) {
        c.vy += 880 * dt;
        c.y += c.vy * dt;
        for (const s of solids) {
          if (c.x > s.x && c.x < s.x + s.w && c.y + 12 >= s.y && c.y + 12 <= s.y + 24 && c.vy > 0) {
            c.y = s.y - 14;
            c.vy = 0;
          }
        }
      }

      const coinBox: Rect = { x: c.x - 13, y: c.y - 13, w: 26, h: 26 };
      if (rectsOverlap(p, coinBox)) {
        c.collected = true;
        this.coinsCount += 1;
        this.score += 100;
        sound.coin();
        this.spawnParticles(c.x, c.y, 8, '#ffd82b', 110, 200);
        this.addText(c.x, c.y - 10, '+100', '#fde047');
      }
    }

    for (const h of this.hearts) {
      if (h.collected) continue;
      h.vy = Math.min(500, h.vy + 900 * dt);
      h.x += h.vx * dt;
      h.y += h.vy * dt;

      for (const s of solids) {
        if (rectsOverlap({ x: h.x - 10, y: h.y - 10, w: 20, h: 20 }, s) && h.vy > 0) {
          h.y = s.y - 10;
          h.vy = -120;
        }
      }

      const heartBox: Rect = { x: h.x - 12, y: h.y - 12, w: 24, h: 24 };
      if (rectsOverlap(p, heartBox)) {
        h.collected = true;
        p.hp = Math.min(p.maxHp, p.hp + 2);
        this.score += 150;
        sound.heal();
        this.spawnParticles(h.x, h.y, 10, '#fb7185', 110, 180);
        this.addText(h.x, h.y - 10, '+2 HP', '#fda4af');
      }
    }
  }

  private updateEffects(dt: number) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }

    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const ft of this.texts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
    }
    this.texts = this.texts.filter((ft) => ft.life > 0);
  }

  private updateCamera(dt: number) {
    const targetX = this.player.x + this.player.w / 2 - this.viewW * 0.36 + this.player.facing * 55;
    const clampedTarget = Math.max(0, Math.min(this.level.width - this.viewW, targetX));
    this.camX += (clampedTarget - this.camX) * (1 - Math.exp(-8.5 * dt));
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Sky + Parallax mountains & clouds
    drawSkyAndBackdrop(ctx, this.viewW, VIRTUAL_H, this.camX, this.elapsed, this.level.theme);

    // Camera shake offset
    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
    }

    ctx.translate(-Math.round(this.camX + sx), Math.round(sy));

    // Dark chasm pit backdrop along the bottom band so gaps between platforms are unmistakable
    const pitGrad = ctx.createLinearGradient(0, 365, 0, VIRTUAL_H);
    pitGrad.addColorStop(0, '#1e1022');
    pitGrad.addColorStop(1, '#09050c');
    ctx.fillStyle = pitGrad;
    ctx.fillRect(Math.max(0, Math.round(this.camX) - 20), 365, this.viewW + 40, VIRTUAL_H - 365);

    // Back decorations (portal flag, subtle accents)
    for (const dec of this.level.decorations) {
      if (dec.layer === 'back') {
        drawDecoration(ctx, dec, this.elapsed);
      }
    }

    // Platforms (ground & ledges)
    for (const plat of this.platforms) {
      drawPlatform(ctx, plat);
    }

    // Hazards (spikes)
    for (const hz of this.level.hazards) {
      drawHazard(ctx, hz);
    }

    // Interactive blocks
    for (const b of this.blocks) {
      drawBlock(ctx, b, this.elapsed);
    }

    // Front decorations (bushes, flowers, rocks)
    for (const dec of this.level.decorations) {
      if (dec.layer === 'front') {
        drawDecoration(ctx, dec, this.elapsed);
      }
    }

    // Collectibles
    for (const c of this.coins) {
      drawCoin(ctx, c, this.elapsed);
    }
    for (const h of this.hearts) {
      drawHeartPickup(ctx, h, this.elapsed);
    }

    // Enemies
    for (const e of this.enemies) {
      drawEnemy(ctx, e, this.elapsed);
    }

    // Projectiles
    for (const pr of this.projectiles) {
      drawProjectile(ctx, pr);
    }

    // Player Hero
    drawPlayer(ctx, this.player, this.elapsed);

    // Particles & floating combat texts
    drawParticlesAndTexts(ctx, this.particles, this.texts);

    ctx.restore();
  }
}
