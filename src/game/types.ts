export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'STAGE_CLEAR' | 'GAME_OVER' | 'VICTORY';

export interface InputState {
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  attackPressed: boolean;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  attackTimer: number;
  attackCooldown: number;
  walkCycle: number;
  squashX: number;
  squashY: number;
  jumpSpin: number;
  attackCombo: number;
}

export type BlockKind = 'brick' | 'question' | 'olive_metal' | 'stone' | 'used';

export interface Block {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BlockKind;
  reward?: 'coin' | 'heart' | 'multi_coin';
  hitsLeft?: number;
  bumpOffset: number;
  bumpVel: number;
  broken?: boolean;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'grass_earth' | 'cliff_ledge' | 'moving_stone';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  originX?: number;
  originY?: number;
  prevX?: number;
  prevY?: number;
}

export interface Coin {
  id: string;
  x: number;
  y: number;
  vy: number;
  bobOffset: number;
  collected: boolean;
  poppedFromBlock?: boolean;
  life?: number;
}

export interface HeartPickup {
  id: string;
  x: number;
  y: number;
  vy: number;
  vx: number;
  collected: boolean;
}

export type EnemyKind = 'skeleton_warrior' | 'skeleton_captain' | 'skeleton_archer';

export interface Enemy {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  patrolMinX: number;
  patrolMaxX: number;
  hp: number;
  maxHp: number;
  walkCycle: number;
  attackTimer: number;
  attackCooldown: number;
  windupTimer: number;
  hurtTimer: number;
  dead: boolean;
  deathTimer: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  fromPlayer: boolean;
  life: number;
}

export interface Decoration {
  kind: 'tree_big' | 'tree_tall' | 'bush' | 'fence' | 'cliff_wall' | 'flower' | 'rock' | 'flag_portal';
  x: number;
  y: number;
  w?: number;
  h?: number;
  layer: 'back' | 'front';
}

export interface Hazard {
  kind: 'spikes';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface LevelTheme {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  mountainFar: string;
  mountainNear: string;
  cloudColor: string;
  cloudShadow: string;
}

export interface LevelDefinition {
  id: number;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  theme: LevelTheme;
  spawn: { x: number; y: number };
  goalX: number;
  goalY: number;
  platforms: Platform[];
  blocks: Omit<Block, 'bumpOffset' | 'bumpVel'>[];
  coins: Omit<Coin, 'vy' | 'bobOffset' | 'collected'>[];
  enemies: Omit<
    Enemy,
    'vx' | 'vy' | 'facing' | 'walkCycle' | 'attackTimer' | 'attackCooldown' | 'windupTimer' | 'hurtTimer' | 'dead' | 'deathTimer'
  >[];
  decorations: Decoration[];
  hazards: Hazard[];
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  coins: number;
  score: number;
  stageIndex: number;
  stageTotal: number;
  stageName: string;
  enemiesRemaining: number;
}
