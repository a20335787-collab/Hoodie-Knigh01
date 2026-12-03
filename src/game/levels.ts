import { LevelDefinition } from './types';

export const VIRTUAL_W = 800;
export const VIRTUAL_H = 450;
export const GROUND_Y = 365;

export const LEVELS: LevelDefinition[] = [
  {
    id: 1,
    name: 'Emerald Valley',
    subtitle: 'Stage 1 · Sunlit Meadows & Skeleton Patrol',
    width: 2800,
    height: VIRTUAL_H,
    theme: {
      skyTop: '#08b6f8',
      skyMid: '#4ad8ff',
      skyBottom: '#b9f4ff',
      mountainFar: '#99a3d6',
      mountainNear: '#747db0',
      cloudColor: '#ffffff',
      cloudShadow: '#bfefff',
    },
    spawn: { x: 140, y: GROUND_Y - 52 },
    goalX: 2660,
    goalY: GROUND_Y,
    platforms: [
      // Main opening meadow
      { x: 0, y: GROUND_Y, w: 1220, h: 86, style: 'grass_earth' },
      // Elevated cliff ledge on right of first valley (like Image 1)
      { x: 860, y: 215, w: 190, h: 48, style: 'cliff_ledge' },
      // Mid valley after first gap
      { x: 1310, y: GROUND_Y, w: 680, h: 86, style: 'grass_earth' },
      // High cliff bridge
      { x: 1520, y: 245, w: 180, h: 36, style: 'cliff_ledge' },
      // Final valley stretch
      { x: 2080, y: GROUND_Y, w: 720, h: 86, style: 'grass_earth' },
      // Upper bonus shelf
      { x: 2260, y: 230, w: 150, h: 34, style: 'cliff_ledge' },
    ],
    blocks: [
      // Iconic Brick - ? - Brick cluster from Image 2
      { id: 'b1-1', x: 270, y: 235, w: 36, h: 36, kind: 'brick' },
      { id: 'b1-2', x: 306, y: 235, w: 36, h: 36, kind: 'question', reward: 'coin', hitsLeft: 1 },
      { id: 'b1-3', x: 342, y: 235, w: 36, h: 36, kind: 'brick' },

      // Olive riveted floating block from Image 1
      { id: 'b1-4', x: 640, y: 235, w: 38, h: 38, kind: 'olive_metal' },

      // Mid-stage rewards
      { id: 'b1-5', x: 1380, y: 240, w: 36, h: 36, kind: 'brick' },
      { id: 'b1-6', x: 1416, y: 240, w: 36, h: 36, kind: 'question', reward: 'heart', hitsLeft: 1 },
      { id: 'b1-7', x: 1452, y: 240, w: 36, h: 36, kind: 'brick' },

      { id: 'b1-8', x: 1780, y: 240, w: 36, h: 36, kind: 'question', reward: 'multi_coin', hitsLeft: 3 },
      { id: 'b1-9', x: 2180, y: 245, w: 38, h: 38, kind: 'olive_metal' },
      { id: 'b1-10', x: 2460, y: 245, w: 36, h: 36, kind: 'question', reward: 'coin', hitsLeft: 1 },
    ],
    coins: [
      // Two coins perched on the brick blocks just like Image 2
      { id: 'c1-1', x: 288, y: 215 },
      { id: 'c1-2', x: 360, y: 215 },

      { id: 'c1-3', x: 659, y: 208 },
      { id: 'c1-4', x: 920, y: 192 },
      { id: 'c1-5', x: 960, y: 192 },
      { id: 'c1-6', x: 1000, y: 192 },

      { id: 'c1-7', x: 1265, y: 310 },
      { id: 'c1-8', x: 1580, y: 222 },
      { id: 'c1-9', x: 1625, y: 222 },

      { id: 'c1-10', x: 2035, y: 310 },
      { id: 'c1-11', x: 2310, y: 205 },
      { id: 'c1-12', x: 2350, y: 205 },
    ],
    enemies: [
      { id: 'e1-1', kind: 'skeleton_warrior', x: 520, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 430, patrolMaxX: 680, hp: 2, maxHp: 2 },
      { id: 'e1-2', kind: 'skeleton_warrior', x: 960, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 830, patrolMaxX: 1120, hp: 2, maxHp: 2 },
      { id: 'e1-3', kind: 'skeleton_warrior', x: 1590, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 1460, patrolMaxX: 1760, hp: 2, maxHp: 2 },
      { id: 'e1-4', kind: 'skeleton_warrior', x: 1850, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 1720, patrolMaxX: 1950, hp: 2, maxHp: 2 },
      { id: 'e1-5', kind: 'skeleton_captain', x: 2340, y: GROUND_Y - 64, w: 34, h: 64, patrolMinX: 2160, patrolMaxX: 2540, hp: 4, maxHp: 4 },
    ],
    decorations: [
      { kind: 'flower', x: 230, y: GROUND_Y, layer: 'front' },
      { kind: 'flower', x: 750, y: GROUND_Y, layer: 'front' },
      { kind: 'rock', x: 1470, y: GROUND_Y, layer: 'front' },
      { kind: 'flag_portal', x: 2660, y: GROUND_Y, layer: 'back' },
    ],
    hazards: [
      { kind: 'spikes', x: 1660, y: GROUND_Y - 14, w: 48, h: 14 },
    ],
  },
  {
    id: 2,
    name: 'Highland Cliffs',
    subtitle: 'Stage 2 · Moving Stone Bridges & Bone Archers',
    width: 3100,
    height: VIRTUAL_H,
    theme: {
      skyTop: '#53b7e8',
      skyMid: '#92daf8',
      skyBottom: '#d9f4ff',
      mountainFar: '#9399b5',
      mountainNear: '#747a96',
      cloudColor: '#ffffff',
      cloudShadow: '#cfeaf7',
    },
    spawn: { x: 110, y: GROUND_Y - 52 },
    goalX: 2940,
    goalY: GROUND_Y,
    platforms: [
      { x: 0, y: GROUND_Y, w: 660, h: 86, style: 'grass_earth' },
      { x: 420, y: 240, w: 180, h: 36, style: 'cliff_ledge' },
      // Moving bridge over ravine
      {
        x: 730,
        y: 320,
        w: 130,
        h: 26,
        style: 'moving_stone',
        moveAxis: 'x',
        moveRange: 130,
        moveSpeed: 1.5,
      },
      { x: 1020, y: GROUND_Y, w: 720, h: 86, style: 'grass_earth' },
      { x: 1220, y: 220, w: 220, h: 38, style: 'cliff_ledge' },
      // Vertical lift
      {
        x: 1810,
        y: 280,
        w: 120,
        h: 26,
        style: 'moving_stone',
        moveAxis: 'y',
        moveRange: 80,
        moveSpeed: 1.7,
      },
      { x: 2010, y: GROUND_Y, w: 1090, h: 86, style: 'grass_earth' },
      { x: 2240, y: 235, w: 210, h: 36, style: 'cliff_ledge' },
    ],
    blocks: [
      { id: 'b2-1', x: 250, y: 240, w: 36, h: 36, kind: 'question', reward: 'coin', hitsLeft: 1 },
      { id: 'b2-2', x: 286, y: 240, w: 36, h: 36, kind: 'brick' },
      { id: 'b2-3', x: 1120, y: 235, w: 38, h: 38, kind: 'olive_metal' },
      { id: 'b2-4', x: 1300, y: 120, w: 36, h: 36, kind: 'question', reward: 'heart', hitsLeft: 1 },
      { id: 'b2-5', x: 1580, y: 240, w: 36, h: 36, kind: 'brick' },
      { id: 'b2-6', x: 1616, y: 240, w: 36, h: 36, kind: 'question', reward: 'multi_coin', hitsLeft: 3 },
      { id: 'b2-7', x: 2140, y: 240, w: 36, h: 36, kind: 'brick' },
      { id: 'b2-8', x: 2176, y: 240, w: 36, h: 36, kind: 'question', reward: 'heart', hitsLeft: 1 },
      { id: 'b2-9', x: 2620, y: 240, w: 38, h: 38, kind: 'olive_metal' },
    ],
    coins: [
      { id: 'c2-1', x: 480, y: 212 },
      { id: 'c2-2', x: 520, y: 212 },
      { id: 'c2-3', x: 790, y: 270 },
      { id: 'c2-4', x: 840, y: 270 },
      { id: 'c2-5', x: 1270, y: 195 },
      { id: 'c2-6', x: 1320, y: 195 },
      { id: 'c2-7', x: 1370, y: 195 },
      { id: 'c2-8', x: 1870, y: 210 },
      { id: 'c2-9', x: 2300, y: 210 },
      { id: 'c2-10', x: 2350, y: 210 },
      { id: 'c2-11', x: 2400, y: 210 },
    ],
    enemies: [
      { id: 'e2-1', kind: 'skeleton_warrior', x: 420, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 310, patrolMaxX: 610, hp: 2, maxHp: 2 },
      { id: 'e2-2', kind: 'skeleton_archer', x: 1360, y: 220 - 52, w: 28, h: 52, patrolMinX: 1230, patrolMaxX: 1410, hp: 2, maxHp: 2 },
      { id: 'e2-3', kind: 'skeleton_warrior', x: 1320, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 1120, patrolMaxX: 1520, hp: 2, maxHp: 2 },
      { id: 'e2-4', kind: 'skeleton_captain', x: 2310, y: GROUND_Y - 64, w: 34, h: 64, patrolMinX: 2140, patrolMaxX: 2540, hp: 4, maxHp: 4 },
      { id: 'e2-5', kind: 'skeleton_archer', x: 2740, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 2630, patrolMaxX: 2850, hp: 2, maxHp: 2 },
    ],
    decorations: [
      { kind: 'flower', x: 210, y: GROUND_Y, layer: 'front' },
      { kind: 'rock', x: 1180, y: GROUND_Y, layer: 'front' },
      { kind: 'flag_portal', x: 2940, y: GROUND_Y, layer: 'back' },
    ],
    hazards: [
      { kind: 'spikes', x: 1510, y: GROUND_Y - 14, w: 48, h: 14 },
      { kind: 'spikes', x: 2560, y: GROUND_Y - 14, w: 48, h: 14 },
    ],
  },
  {
    id: 3,
    name: 'Citadel Valley',
    subtitle: 'Stage 3 · Golden Sunset & Skeleton Warlord',
    width: 3200,
    height: VIRTUAL_H,
    theme: {
      skyTop: '#4a7ab5',
      skyMid: '#8ec5e8',
      skyBottom: '#fde6c4',
      mountainFar: '#7d7899',
      mountainNear: '#5e5a78',
      cloudColor: '#fff5e6',
      cloudShadow: '#e6c9b8',
    },
    spawn: { x: 110, y: GROUND_Y - 52 },
    goalX: 3040,
    goalY: GROUND_Y,
    platforms: [
      { x: 0, y: GROUND_Y, w: 780, h: 86, style: 'grass_earth' },
      { x: 380, y: 245, w: 160, h: 34, style: 'cliff_ledge' },
      {
        x: 840,
        y: 310,
        w: 130,
        h: 26,
        style: 'moving_stone',
        moveAxis: 'x',
        moveRange: 140,
        moveSpeed: 1.8,
      },
      { x: 1140, y: GROUND_Y, w: 860, h: 86, style: 'grass_earth' },
      { x: 1400, y: 225, w: 240, h: 36, style: 'cliff_ledge' },
      { x: 2090, y: GROUND_Y, w: 1110, h: 86, style: 'grass_earth' },
      { x: 2300, y: 235, w: 180, h: 36, style: 'cliff_ledge' },
    ],
    blocks: [
      { id: 'b3-1', x: 220, y: 235, w: 36, h: 36, kind: 'question', reward: 'multi_coin', hitsLeft: 3 },
      { id: 'b3-2', x: 640, y: 245, w: 38, h: 38, kind: 'olive_metal' },
      { id: 'b3-3', x: 1240, y: 240, w: 36, h: 36, kind: 'brick' },
      { id: 'b3-4', x: 1276, y: 240, w: 36, h: 36, kind: 'question', reward: 'heart', hitsLeft: 1 },
      { id: 'b3-5', x: 1312, y: 240, w: 36, h: 36, kind: 'brick' },
      { id: 'b3-6', x: 1770, y: 240, w: 36, h: 36, kind: 'question', reward: 'coin', hitsLeft: 1 },
      { id: 'b3-7', x: 2220, y: 240, w: 36, h: 36, kind: 'question', reward: 'heart', hitsLeft: 1 },
      { id: 'b3-8', x: 2560, y: 240, w: 38, h: 38, kind: 'olive_metal' },
    ],
    coins: [
      { id: 'c3-1', x: 430, y: 220 },
      { id: 'c3-2', x: 470, y: 220 },
      { id: 'c3-3', x: 900, y: 265 },
      { id: 'c3-4', x: 1470, y: 200 },
      { id: 'c3-5', x: 1520, y: 200 },
      { id: 'c3-6', x: 1570, y: 200 },
      { id: 'c3-7', x: 2360, y: 210 },
      { id: 'c3-8', x: 2410, y: 210 },
    ],
    enemies: [
      { id: 'e3-1', kind: 'skeleton_warrior', x: 520, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 380, patrolMaxX: 720, hp: 3, maxHp: 3 },
      { id: 'e3-2', kind: 'skeleton_archer', x: 1520, y: 225 - 52, w: 28, h: 52, patrolMinX: 1410, patrolMaxX: 1610, hp: 2, maxHp: 2 },
      { id: 'e3-3', kind: 'skeleton_captain', x: 1650, y: GROUND_Y - 64, w: 34, h: 64, patrolMinX: 1420, patrolMaxX: 1880, hp: 4, maxHp: 4 },
      { id: 'e3-4', kind: 'skeleton_warrior', x: 2340, y: GROUND_Y - 52, w: 28, h: 52, patrolMinX: 2150, patrolMaxX: 2500, hp: 3, maxHp: 3 },
      // Final Skeleton Warlord
      { id: 'e3-5', kind: 'skeleton_captain', x: 2760, y: GROUND_Y - 64, w: 36, h: 64, patrolMinX: 2540, patrolMaxX: 2920, hp: 7, maxHp: 7 },
    ],
    decorations: [
      { kind: 'rock', x: 300, y: GROUND_Y, layer: 'front' },
      { kind: 'flower', x: 1720, y: GROUND_Y, layer: 'front' },
      { kind: 'flag_portal', x: 3040, y: GROUND_Y, layer: 'back' },
    ],
    hazards: [
      { kind: 'spikes', x: 1360, y: GROUND_Y - 14, w: 48, h: 14 },
      { kind: 'spikes', x: 2510, y: GROUND_Y - 14, w: 48, h: 14 },
    ],
  },
];
