import {
  Block,
  Coin,
  Decoration,
  Enemy,
  FloatingText,
  Hazard,
  HeartPickup,
  LevelTheme,
  Particle,
  Platform,
  Player,
  Projectile,
} from './types';

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const EXACT_BG_SRC = '/assets/aistudio/file_00000000297481fab67453977b4968c8_db9e70e6.png';
const EXACT_HERO_SRC = '/assets/hero-character.png';
const EXACT_SWORD_SRC = '/assets/hero-sword.png';
let bgImage: HTMLImageElement | null = null;
let heroImage: HTMLImageElement | null = null;
let heroSwordImage: HTMLImageElement | null = null;
if (typeof window !== 'undefined') {
  bgImage = new Image();
  bgImage.src = EXACT_BG_SRC;
  heroImage = new Image();
  heroImage.src = EXACT_HERO_SRC;
  heroSwordImage = new Image();
  heroSwordImage.src = EXACT_SWORD_SRC;
}

export function drawSkyAndBackdrop(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  camX: number,
  time: number,
  theme: LevelTheme
) {
  // Use the exact 100% reference background image seamlessly mirror-tiled with parallax
  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    const tileW = Math.round(viewH * (bgImage.naturalWidth / bgImage.naturalHeight));
    const scrollX = Math.max(0, camX * 0.25);
    const startTile = Math.floor(scrollX / tileW);
    const endTile = Math.ceil((scrollX + viewW) / tileW);

    for (let t = startTile; t <= endTile; t++) {
      const drawX = Math.round(t * tileW - scrollX);
      if (Math.abs(t) % 2 === 1) {
        ctx.save();
        ctx.translate(drawX + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(bgImage, 0, 0, tileW, viewH);
        ctx.restore();
      } else {
        ctx.drawImage(bgImage, drawX, 0, tileW, viewH);
      }
    }
    return;
  }

  // Fallback while image finishes decoding on initial millisecond
  const grad = ctx.createLinearGradient(0, 0, 0, viewH * 0.78);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.45, theme.skyMid);
  grad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Subtle horizontal sky banding at top for authentic pixel-art sky feel
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 48, viewW, 24);
  ctx.fillRect(0, 96, viewW, 32);

  // High wispy cyan-tinted pixel clouds (like upper center cloud in image)
  const highCloudScroll = camX * 0.08 + time * 5;
  for (let i = -1; i < 5; i++) {
    const cx = ((i * 290 - (highCloudScroll % 290)) + 290) % (viewW + 320) - 160;
    const cy = 34 + (Math.abs(i * 23) % 28);
    drawWispySkyCloud(ctx, cx, cy);
  }

  // Large billowing pixel-stepped white cloud banks (left & behind mountains)
  const cloudScroll = camX * 0.14 + time * 4;
  const bankPeriod = 540;
  for (let rep = -1; rep <= 3; rep++) {
    const bx = rep * bankPeriod - (cloudScroll % bankPeriod);
    drawBillowingPixelCloudBank(ctx, bx, 108, theme.cloudColor, theme.cloudShadow);
    drawBillowingPixelCloudBank(ctx, bx + 270, 138, theme.cloudColor, theme.cloudShadow);
  }

  // Far sunlit snow-ridged mountain range (parallax 0.22)
  const farShift = -(camX * 0.22);
  const farPeriod = 900;
  const farPeaks: Array<[number, number, number, number]> = [
    // [leftBaseX, peakX, peakY, rightBaseX]
    [-40, 120, 178, 280],
    [180, 355, 132, 560],
    [430, 565, 205, 700],
    [600, 740, 156, 920],
  ];

  for (let rep = -1; rep <= 2; rep++) {
    const base = rep * farPeriod + (farShift % farPeriod);
    for (const [lx, px, py, rx] of farPeaks) {
      drawSunlitMountainPeak(
        ctx,
        base + lx,
        viewH - 45,
        base + px,
        py,
        base + rx,
        theme.mountainFar
      );
    }
  }

  // Closer cool slate-purple mountain foothills (parallax 0.34)
  const nearShift = -(camX * 0.34);
  const nearPeriod = 840;
  const nearPeaks = [
    [0, 295],
    [95, 222],
    [195, 272],
    [320, 198],
    [445, 265],
    [575, 212],
    [710, 278],
    [840, 232],
  ];
  ctx.fillStyle = theme.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, viewH);
  for (let rep = -1; rep <= 2; rep++) {
    const base = rep * nearPeriod + (nearShift % nearPeriod);
    for (const [px, py] of nearPeaks) {
      ctx.lineTo(base + px, py);
    }
  }
  ctx.lineTo(viewW + 200, viewH);
  ctx.closePath();
  ctx.fill();

  // Distant sunlit ridge accent on near mountains
  ctx.fillStyle = 'rgba(205, 214, 248, 0.22)';
  for (let rep = -1; rep <= 2; rep++) {
    const base = rep * nearPeriod + (nearShift % nearPeriod);
    ctx.beginPath();
    ctx.moveTo(base + 320, 198);
    ctx.lineTo(base + 195, 272);
    ctx.lineTo(base + 275, 272);
    ctx.closePath();
    ctx.fill();
  }

  // Distant teal-green forest silhouette line along valley floor (parallax 0.45)
  const forestShift = -(camX * 0.45);
  const forestBaseY = viewH - 76;
  ctx.fillStyle = '#5ab8a0';
  ctx.fillRect(0, forestBaseY, viewW, 80);
  for (let x = -32; x < viewW + 48; x += 22) {
    const wx = x - (forestShift % 22);
    const h = 10 + Math.abs(Math.round(Math.sin((x + forestShift) * 0.13) * 14));
    pxRect(ctx, wx, forestBaseY - h, 18, h + 4, '#5ab8a0');
    pxRect(ctx, wx + 4, forestBaseY - h - 4, 10, 5, '#6cc7ae');
    pxRect(ctx, wx + 12, forestBaseY - h + 4, 8, h, '#48a189');
  }
}

function drawSunlitMountainPeak(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  baseY: number,
  peakX: number,
  peakY: number,
  rightX: number,
  shadedColor: string
) {
  // Right shaded lavender face
  ctx.fillStyle = shadedColor;
  ctx.beginPath();
  ctx.moveTo(leftX, baseY);
  ctx.lineTo(peakX, peakY);
  ctx.lineTo(rightX, baseY);
  ctx.closePath();
  ctx.fill();

  // Left sunlit pale-lavender/snow slope (matching iconic bright left slopes in reference image)
  ctx.fillStyle = '#d7e0fa';
  ctx.beginPath();
  ctx.moveTo(leftX, baseY);
  ctx.lineTo(peakX, peakY);
  ctx.lineTo(peakX + (rightX - peakX) * 0.14, baseY);
  ctx.closePath();
  ctx.fill();

  // Brightest snow crest highlight on left ridge
  ctx.fillStyle = '#f2f6ff';
  ctx.beginPath();
  ctx.moveTo(leftX + (peakX - leftX) * 0.35, baseY - (baseY - peakY) * 0.35);
  ctx.lineTo(peakX, peakY);
  ctx.lineTo(peakX + 10, peakY + 26);
  ctx.lineTo(leftX + (peakX - leftX) * 0.48, baseY - (baseY - peakY) * 0.3);
  ctx.closePath();
  ctx.fill();
}

function drawWispySkyCloud(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const rx = Math.round(x / 3) * 3;
  const ry = Math.round(y / 3) * 3;
  // Crisp cyan-white stepped cloud
  pxRect(ctx, rx + 30, ry - 9, 24, 6, '#e2f9ff');
  pxRect(ctx, rx + 18, ry - 3, 54, 9, '#c8f4ff');
  pxRect(ctx, rx + 6, ry + 6, 84, 9, '#a9ebff');
  pxRect(ctx, rx, ry + 12, 96, 6, '#90e3ff');
  pxRect(ctx, rx + 24, ry - 6, 36, 9, '#effcff');
}

function drawBillowingPixelCloudBank(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  shadow: string
) {
  const rx = Math.round(x / 4) * 4;
  const ry = Math.round(y / 4) * 4;
  // Soft ice-blue stepped underside
  pxRect(ctx, rx - 8, ry + 36, 204, 52, shadow);
  pxRect(ctx, rx + 12, ry + 20, 164, 20, shadow);

  // Pure white stepped pixel cloud domes
  pxRect(ctx, rx, ry + 28, 188, 36, color);
  pxRect(ctx, rx + 16, ry + 12, 64, 24, color);
  pxRect(ctx, rx + 28, ry, 36, 16, color);
  pxRect(ctx, rx + 72, ry + 4, 56, 28, color);
  pxRect(ctx, rx + 84, ry - 12, 32, 20, color);
  pxRect(ctx, rx + 124, ry + 16, 48, 22, color);
}

export function drawDecoration(
  ctx: CanvasRenderingContext2D,
  dec: Decoration,
  time: number
) {
  const x = Math.round(dec.x);
  const y = Math.round(dec.y);

  switch (dec.kind) {
    case 'cliff_wall': {
      const w = dec.w ?? 140;
      const h = dec.h ?? 240;
      // Deep purplish-slate cliff matching right side of reference image
      pxRect(ctx, x, y, w, h, '#4f4354');
      pxRect(ctx, x + 8, y + 6, w - 12, h - 6, '#5c4d61');
      // Jagged pixel rock ledges along cliff edge
      for (let ry = y + 14; ry < y + h - 18; ry += 22) {
        const stepOut = ((ry * 11) % 20) - 8;
        pxRect(ctx, x - 8 + stepOut, ry, 24, 16, '#2f2736');
        pxRect(ctx, x - 5 + stepOut, ry + 2, 18, 12, '#7d778f');
        pxRect(ctx, x - 3 + stepOut, ry + 3, 10, 5, '#9ea0b8');
        pxRect(ctx, x + w - 28, ry + 10, 20, 12, '#75667a');
      }
      // Grass cap overhang
      pxRect(ctx, x - 8, y - 8, w + 14, 14, '#1b4719');
      pxRect(ctx, x - 6, y - 8, w + 10, 9, '#49c821');
      pxRect(ctx, x - 4, y - 8, w + 6, 4, '#92f938');
      break;
    }

    case 'tree_big': {
      // Thick gnarled trunk with sunlit olive-yellow left bark & roots (100% matching left tree in image)
      pxRect(ctx, x + 34, y - 96, 26, 96, '#2d1b12');
      pxRect(ctx, x + 37, y - 96, 20, 96, '#754e24');
      pxRect(ctx, x + 37, y - 94, 7, 94, '#b8b21d'); // Sunlit olive-yellow left bark
      pxRect(ctx, x + 39, y - 88, 3, 84, '#d9d82b');
      pxRect(ctx, x + 51, y - 92, 6, 92, '#472a16'); // Right shadow bark
      // Flared roots & left branch
      pxRect(ctx, x + 24, y - 12, 46, 12, '#2d1b12');
      pxRect(ctx, x + 27, y - 10, 40, 10, '#754e24');
      pxRect(ctx, x + 28, y - 9, 10, 9, '#b8b21d');
      // Branch angling up-left
      pxRect(ctx, x + 20, y - 92, 20, 10, '#2d1b12');
      pxRect(ctx, x + 22, y - 90, 16, 7, '#876028');
      pxRect(ctx, x + 22, y - 90, 6, 6, '#c2bd23');

      // Rich multi-lobed pixel-stepped canopy (matching left tree silhouette)
      drawLeafCluster(ctx, x + 16, y - 108, 30);
      drawLeafCluster(ctx, x + 76, y - 108, 32);
      drawLeafCluster(ctx, x + 46, y - 118, 42);
      drawLeafCluster(ctx, x + 28, y - 140, 32);
      drawLeafCluster(ctx, x + 62, y - 138, 32);
      drawLeafCluster(ctx, x + 45, y - 156, 28);
      break;
    }

    case 'tree_tall': {
      // Tall slender trunk with Y-fork and right branch stub (100% matching center-right tree in image)
      pxRect(ctx, x + 22, y - 142, 20, 142, '#2d1b12');
      pxRect(ctx, x + 25, y - 142, 14, 142, '#785224');
      pxRect(ctx, x + 25, y - 138, 6, 138, '#bfba22'); // Sunlit yellow-olive bark highlight
      pxRect(ctx, x + 27, y - 130, 3, 125, '#e2e034');
      pxRect(ctx, x + 35, y - 138, 4, 138, '#4a2c17');
      // Flared base
      pxRect(ctx, x + 16, y - 10, 32, 10, '#2d1b12');
      pxRect(ctx, x + 18, y - 8, 28, 8, '#785224');
      pxRect(ctx, x + 20, y - 8, 8, 8, '#bfba22');
      // Y-fork branches into canopy
      pxRect(ctx, x + 36, y - 156, 14, 18, '#2d1b12');
      pxRect(ctx, x + 38, y - 154, 10, 16, '#785224');
      pxRect(ctx, x + 38, y - 154, 4, 14, '#bfba22');
      // Small horizontal branch stub on right side (exact match!)
      pxRect(ctx, x + 42, y - 78, 17, 7, '#2d1b12');
      pxRect(ctx, x + 42, y - 76, 15, 4, '#805727');
      pxRect(ctx, x + 44, y - 76, 11, 2, '#bfba22');

      // Asymmetric layered pixel foliage canopy
      drawLeafCluster(ctx, x + 16, y - 148, 27);
      drawLeafCluster(ctx, x + 56, y - 154, 30);
      drawLeafCluster(ctx, x + 26, y - 178, 34);
      drawLeafCluster(ctx, x + 44, y - 196, 32);
      drawLeafCluster(ctx, x + 34, y - 210, 24);
      break;
    }

    case 'bush': {
      const w = dec.w ?? 64;
      const bw = Math.round(w / 3) * 3;
      // Pixel-stepped bush matching foreground bushes
      pxRect(ctx, x + 6, y - 21, bw - 12, 21, '#16262f');
      pxRect(ctx, x, y - 15, bw, 15, '#16262f');
      pxRect(ctx, x + 3, y - 15, bw - 6, 15, '#1b6339');
      pxRect(ctx, x + 6, y - 18, bw - 12, 14, '#36b532');
      pxRect(ctx, x + 12, y - 24, bw - 24, 12, '#6be524');
      pxRect(ctx, x + 15, y - 21, bw - 34, 6, '#b8ff36');
      break;
    }

    case 'fence': {
      const w = dec.w ?? 160;
      const posts = Math.max(2, Math.floor(w / 42));
      // Horizontal rails
      pxRect(ctx, x, y - 26, w, 6, '#3b2b18');
      pxRect(ctx, x + 2, y - 25, w - 4, 4, '#907f34');
      pxRect(ctx, x, y - 14, w, 6, '#3b2b18');
      pxRect(ctx, x + 2, y - 13, w - 4, 4, '#907f34');
      // Vertical posts
      for (let i = 0; i <= posts; i++) {
        const px = x + Math.round((i * (w - 8)) / posts);
        pxRect(ctx, px, y - 34, 8, 34, '#3b2b18');
        pxRect(ctx, px + 2, y - 32, 4, 32, '#9c8c38');
        pxRect(ctx, px + 2, y - 32, 4, 5, '#d4d957');
      }
      break;
    }

    case 'flower': {
      const sway = Math.sin(time * 3 + x * 0.1) * 1.5;
      pxRect(ctx, x + 3, y - 10, 2, 10, '#2ea823');
      pxRect(ctx, x + 1 + sway, y - 14, 6, 5, '#ffeb3b');
      pxRect(ctx, x + 3 + sway, y - 13, 2, 2, '#f97316');
      break;
    }

    case 'rock': {
      pxRect(ctx, x, y - 14, 24, 14, '#3b3744');
      pxRect(ctx, x + 3, y - 12, 18, 10, '#6a6578');
      pxRect(ctx, x + 5, y - 11, 10, 4, '#9590a6');
      break;
    }

    case 'flag_portal': {
      // Tall victory pole with fluttering golden banner
      pxRect(ctx, x + 10, y - 128, 8, 128, '#2d2420');
      pxRect(ctx, x + 12, y - 128, 4, 128, '#cbd5e1');
      pxRect(ctx, x + 8, y - 134, 12, 10, '#facc15');
      const wave = Math.sin(time * 5) * 3;
      pxRect(ctx, x + 18, y - 124, 42, 26, '#14532d');
      pxRect(ctx, x + 18, y - 122 + wave * 0.3, 40, 22, '#22c55e');
      pxRect(ctx, x + 28, y - 116 + wave * 0.3, 18, 10, '#fde047');
      // Stone pedestal
      pxRect(ctx, x, y - 12, 28, 12, '#475569');
      pxRect(ctx, x + 2, y - 10, 24, 8, '#94a3b8');
      break;
    }
  }
}

const leafClusterCache = new Map<number, HTMLCanvasElement>();

function getLeafClusterSprite(rr: number): HTMLCanvasElement {
  const cached = leafClusterCache.get(rr);
  if (cached) return cached;

  const p = 3;
  const pad = p * 2;
  const half = rr + pad;
  const size = half * 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (octx) {
    for (let dy = -rr - p; dy <= rr + p; dy += p) {
      for (let dx = -rr - p; dx <= rr + p; dx += p) {
        const bump = Math.sin(dx * 0.19) * 3.5 + Math.cos(dy * 0.21) * 3.5;
        const dist = Math.hypot(dx, dy) + bump * 0.45;
        if (dist > rr + p * 0.8) continue;

        let color: string;
        if (dist > rr - p * 0.35) {
          color = '#16262f';
        } else {
          const light = (-dx - dy * 1.15) / (rr * 1.5);
          const dither = ((Math.abs(dx + dy) / p) % 2) * 0.08;
          const val = light + dither;
          if (val > 0.42) {
            color = '#b8ff36';
          } else if (val > 0.08) {
            color = '#6be622';
          } else if (val > -0.35) {
            color = '#2aa836';
          } else {
            color = '#15543c';
          }
        }

        octx.fillStyle = color;
        octx.fillRect(half + dx, half + dy, p, p);
      }
    }
  }

  leafClusterCache.set(rr, off);
  return off;
}

function drawLeafCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  const p = 3;
  const rx = Math.round(cx / p) * p;
  const ry = Math.round(cy / p) * p;
  const rr = Math.round(r / p) * p;
  const sprite = getLeafClusterSprite(rr);
  const half = sprite.width / 2;
  ctx.drawImage(sprite, rx - half, ry - half);
}

export function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform) {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const w = Math.round(p.w);
  const h = Math.round(p.h);

  if (p.style === 'moving_stone') {
    pxRect(ctx, x, y, w, h, '#272936');
    pxRect(ctx, x + 3, y + 3, w - 6, h - 6, '#646b7d');
    pxRect(ctx, x + 3, y + 3, w - 6, 6, '#48c821');
    pxRect(ctx, x + 3, y + 3, w - 6, 3, '#88f542');
    // Rivets
    pxRect(ctx, x + 8, y + h - 8, 4, 4, '#94a3b8');
    pxRect(ctx, x + w - 12, y + h - 8, 4, 4, '#94a3b8');
    return;
  }

  if (p.style === 'cliff_ledge') {
    // Elevated rocky cliff platform (like upper right in Image 1)
    pxRect(ctx, x, y + 10, w, h - 10, '#3a2b28');
    pxRect(ctx, x + 4, y + 10, w - 8, h - 16, '#6e5849');
    for (let sx = x + 6; sx < x + w - 14; sx += 20) {
      pxRect(ctx, sx, y + 14, 14, 10, '#8d7360');
      pxRect(ctx, sx + 4, y + h - 12, 10, 8, '#4a3b34');
    }
    // Grass overhang
    pxRect(ctx, x - 4, y, w + 8, 12, '#1e4a18');
    pxRect(ctx, x - 2, y, w + 4, 9, '#45c222');
    pxRect(ctx, x, y, w, 4, '#88f542');
    return;
  }

  // Standard grass + dark maroon-brown earth sliced 100% from exact reference image
  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    const natW = bgImage.naturalWidth;
    const natH = bgImage.naturalHeight;
    // Grass top starts at ~81.1% of reference image height
    const srcY = Math.round(natH * 0.811);
    const srcH = natH - srcY;
    const destTileW = Math.round(h * (natW / srcH));

    let curX = x;
    let remaining = w;

    while (remaining > 0) {
      const tileIdx = Math.floor(Math.max(0, curX) / destTileW);
      const offsetInTile = Math.max(0, curX) % destTileW;
      const sliceW = Math.min(remaining, destTileW - offsetInTile);
      const srcX = Math.round((offsetInTile / destTileW) * natW);
      const srcSliceW = Math.max(1, Math.round((sliceW / destTileW) * natW));

      if (tileIdx % 2 === 1) {
        const mirSrcX = Math.max(0, natW - srcX - srcSliceW);
        ctx.save();
        ctx.translate(curX + sliceW, y);
        ctx.scale(-1, 1);
        ctx.drawImage(bgImage, mirSrcX, srcY, srcSliceW, srcH, 0, 0, sliceW, h);
        ctx.restore();
      } else {
        ctx.drawImage(bgImage, srcX, srcY, srcSliceW, srcH, curX, y, sliceW, h);
      }

      curX += sliceW;
      remaining -= sliceW;
    }

    // Subtle dark edge borders on pit drops
    pxRect(ctx, x, y + 8, 3, h - 8, '#23101b');
    pxRect(ctx, x + w - 3, y + 8, 3, h - 8, '#23101b');
    return;
  }

  pxRect(ctx, x, y + 10, w, h - 10, '#381e2c');

  // Embedded soil rocks & dirt mottling
  const step = 48;
  for (let gx = x + 12; gx < x + w - 16; gx += step) {
    const hash = Math.abs((gx * 13) % 23);
    // Top pebble
    pxRect(ctx, gx, y + 26 + (hash % 12), 14, 10, '#291420');
    pxRect(ctx, gx + 2, y + 27 + (hash % 12), 10, 7, '#6d5b54');
    pxRect(ctx, gx + 3, y + 27 + (hash % 12), 5, 3, '#948075');

    // Deeper rock
    if (h > 64) {
      pxRect(ctx, gx + 20, y + 54 + (hash % 10), 12, 8, '#534340');
    }
  }

  // Vibrant grass strip along top
  pxRect(ctx, x, y, w, 12, '#237317');
  pxRect(ctx, x, y, w, 8, '#46c720');
  pxRect(ctx, x, y, w, 3, '#89f542');

  // Hanging grass tufts & soil border
  for (let tx = x; tx < x + w; tx += 12) {
    const drop = ((tx * 7) % 9) + 3;
    pxRect(ctx, tx + 2, y + 9, 6, drop, '#298719');
    pxRect(ctx, tx + 3, y + 8, 4, Math.max(2, drop - 2), '#46c720');
  }
}

export function drawBlock(ctx: CanvasRenderingContext2D, b: Block, time: number) {
  if (b.broken) return;
  const x = Math.round(b.x);
  const y = Math.round(b.y + b.bumpOffset);
  const w = Math.round(b.w);
  const h = Math.round(b.h);

  if (b.kind === 'olive_metal') {
    // Olive square block with corner rivets (from Image 1)
    pxRect(ctx, x, y, w, h, '#282914');
    pxRect(ctx, x + 2, y + 2, w - 4, h - 4, '#7d7b38');
    pxRect(ctx, x + 2, y + 2, w - 4, 3, '#a6a452');
    pxRect(ctx, x + 2, y + h - 5, w - 4, 3, '#575522');
    // 4 corner rivets
    pxRect(ctx, x + 5, y + 5, 3, 3, '#3c3b19');
    pxRect(ctx, x + w - 8, y + 5, 3, 3, '#3c3b19');
    pxRect(ctx, x + 5, y + h - 8, 3, 3, '#3c3b19');
    pxRect(ctx, x + w - 8, y + h - 8, 3, 3, '#3c3b19');
    return;
  }

  if (b.kind === 'brick') {
    // Terracotta brick block (from Image 2)
    pxRect(ctx, x, y, w, h, '#2c150c');
    pxRect(ctx, x + 2, y + 2, w - 4, h - 4, '#b86234');
    // Mortar lines
    pxRect(ctx, x + 2, y + Math.floor(h / 2) - 1, w - 4, 2, '#693116');
    pxRect(ctx, x + Math.floor(w / 2) - 1, y + 2, 2, Math.floor(h / 2) - 2, '#693116');
    pxRect(ctx, x + Math.floor(w / 4), y + Math.floor(h / 2) + 1, 2, Math.floor(h / 2) - 3, '#693116');
    pxRect(ctx, x + Math.floor((w * 3) / 4), y + Math.floor(h / 2) + 1, 2, Math.floor(h / 2) - 3, '#693116');
    // Highlight
    pxRect(ctx, x + 2, y + 2, w - 4, 2, '#df8a56');
    return;
  }

  if (b.kind === 'used') {
    pxRect(ctx, x, y, w, h, '#272019');
    pxRect(ctx, x + 2, y + 2, w - 4, h - 4, '#6e5c44');
    pxRect(ctx, x + 5, y + 5, 3, 3, '#3e3326');
    pxRect(ctx, x + w - 8, y + 5, 3, 3, '#3e3326');
    pxRect(ctx, x + 5, y + h - 8, 3, 3, '#3e3326');
    pxRect(ctx, x + w - 8, y + h - 8, 3, 3, '#3e3326');
    return;
  }

  if (b.kind === 'question') {
    // Glowing golden ? block (from Image 2)
    const pulse = Math.sin(time * 5) > 0.3;
    pxRect(ctx, x, y, w, h, '#3d2405');
    pxRect(ctx, x + 2, y + 2, w - 4, h - 4, pulse ? '#ffe438' : '#f7c91e');
    pxRect(ctx, x + 2, y + 2, w - 4, 3, '#fff6a8');
    pxRect(ctx, x + 2, y + h - 5, w - 4, 3, '#c98810');

    // Corner rivets
    pxRect(ctx, x + 5, y + 5, 3, 3, '#9c6306');
    pxRect(ctx, x + w - 8, y + 5, 3, 3, '#9c6306');
    pxRect(ctx, x + 5, y + h - 8, 3, 3, '#9c6306');
    pxRect(ctx, x + w - 8, y + h - 8, 3, 3, '#9c6306');

    // Crisp pixel "?" symbol
    const qx = x + Math.floor(w / 2);
    const qy = y + Math.floor(h / 2);
    // Shadow
    drawQuestionGlyph(ctx, qx + 2, qy + 2, '#a36808');
    // White face
    drawQuestionGlyph(ctx, qx, qy, '#ffffff');
    return;
  }

  // Stone block
  pxRect(ctx, x, y, w, h, '#252a34');
  pxRect(ctx, x + 2, y + 2, w - 4, h - 4, '#6b7280');
  pxRect(ctx, x + 2, y + 2, w - 4, 3, '#9ca3af');
}

function drawQuestionGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string
) {
  pxRect(ctx, cx - 5, cy - 10, 10, 3, color);
  pxRect(ctx, cx - 7, cy - 8, 3, 4, color);
  pxRect(ctx, cx + 4, cy - 8, 3, 6, color);
  pxRect(ctx, cx - 1, cy - 2, 5, 3, color);
  pxRect(ctx, cx - 2, cy, 4, 4, color);
  pxRect(ctx, cx - 2, cy + 7, 4, 4, color);
}

export function drawCoin(ctx: CanvasRenderingContext2D, c: Coin, time: number) {
  if (c.collected) return;
  const cx = Math.round(c.x);
  const bob = c.poppedFromBlock ? 0 : Math.sin(time * 4.5 + c.bobOffset) * 3;
  const cy = Math.round(c.y + bob);

  // Spin width subtly
  const spin = Math.abs(Math.cos(time * 4 + c.bobOffset));
  const rx = Math.max(5, Math.round(12 * (0.55 + 0.45 * spin)));
  const ry = 13;

  // Outline
  ctx.fillStyle = '#4f2c04';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer gold rim
  ctx.fillStyle = '#e5940c';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner bright gold face
  ctx.fillStyle = '#ffd82b';
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(3, rx - 3), ry - 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Diagonal white shine streak (matching Image 1 & 2)
  if (rx > 7) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 5);
    ctx.lineTo(cx + 5, cy - 5);
    ctx.stroke();

    // Inner coin slot mark
    pxRect(ctx, cx - 1, cy - 6, 2, 12, '#d4820a');
  }
}

export function drawHeartPickup(ctx: CanvasRenderingContext2D, h: HeartPickup, time: number) {
  if (h.collected) return;
  const bob = Math.sin(time * 5) * 2.5;
  drawPixelHeart(ctx, h.x - 10, h.y - 9 + bob, 2);
}

export function drawPixelHeart(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 2) {
  const s = scale;
  // Crisp pixel heart matching HUD & pickups
  const rows = [
    '..OOO..OOO..',
    '.ORRRROORRO.',
    'ORRWWWRRRRRO',
    'ORRWWRRRRRRO',
    'ORRRRRRRRRRO',
    '.ORRRRRRRRO.',
    '..ORRRRRRO..',
    '...ORRRO....',
    '....ORO.....',
    '.....O......',
  ];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      ctx.fillStyle = ch === 'O' ? '#240b0e' : ch === 'W' ? '#ff99a8' : '#ef233c';
      ctx.fillRect(Math.round(x + c * s), Math.round(y + r * s), s, s);
    }
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, time: number) {
  // Blink when invulnerable
  if (p.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
    return;
  }

  if (!heroImage || !heroImage.complete || heroImage.naturalWidth === 0) {
    return;
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isMoving = p.onGround && Math.abs(p.vx) > 15;
  const isAttacking = p.attackTimer > 0;
  const attackProgress = isAttacking ? Math.min(1, Math.max(0, 1 - p.attackTimer / 0.28)) : 0;

  // Subtle neutral movement bounce & forward strike lunge (no pose distortion, no added objects)
  const idleFloat = p.onGround && !isMoving ? Math.sin(time * 3.2) * 1.0 : 0;
  const walkBounce = isMoving ? -Math.abs(Math.sin(p.walkCycle)) * 2.5 : 0;
  const lungeX = isAttacking ? p.facing * Math.sin(attackProgress * Math.PI) * 7 : 0;

  const centerX = Math.round(p.x + p.w / 2 + lungeX);
  const bottomY = Math.round(p.y + p.h + idleFloat + walkBounce);

  // Preserve exact original proportions (491 x 1351) with zero squashing or pixelation
  const drawH = 74;
  const drawW = (drawH * heroImage.naturalWidth) / heroImage.naturalHeight;

  ctx.translate(centerX, bottomY);
  // Original reference artwork faces left (-1); mirror horizontally when facing right (+1)
  ctx.scale(p.facing === 1 ? -1 : 1, 1);

  // Draw the exact sword held naturally in the character's forward hand (behind the cuff/hand)
  if (heroSwordImage && heroSwordImage.complete && heroSwordImage.naturalWidth > 0) {
    const swordScale = 0.92;
    const swordW = (drawH * heroSwordImage.naturalWidth * swordScale) / heroImage.naturalHeight;
    const swordH = (swordW * heroSwordImage.naturalHeight) / heroSwordImage.naturalWidth;
    const handX = drawW * (-0.5 + 34 / 491);
    const handY = drawH * (-1 + 752 / 1351);
    const swingAngle = isAttacking ? Math.sin(attackProgress * Math.PI) * 0.85 : 0;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(handX, handY);
    ctx.rotate((-68 * Math.PI) / 180 + swingAngle);
    ctx.scale(-1, 1);
    ctx.drawImage(heroSwordImage, -0.191 * swordW, -0.767 * swordH, swordW, swordH);
    ctx.restore();
  }

  ctx.drawImage(heroImage, -drawW / 2, -drawH, drawW, drawH);

  ctx.restore();
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  if (e.dead && e.deathTimer <= 0) return;

  ctx.save();
  const centerX = e.x + e.w / 2;
  const bottomY = e.y + e.h;
  ctx.translate(centerX, bottomY);

  if (e.dead) {
    ctx.globalAlpha = Math.max(0, e.deathTimer / 0.35);
    ctx.translate(0, (1 - e.deathTimer / 0.35) * 10);
  }

  ctx.scale(e.facing, 1);

  const isCaptain = e.kind === 'skeleton_captain';
  const isArcher = e.kind === 'skeleton_archer';
  const s = isCaptain ? 1.25 : 1;
  ctx.scale(s, s);

  const stride = Math.sin(e.walkCycle) * 4;
  const bone = e.hurtTimer > 0 ? '#ffffff' : '#dfd9bf';
  const boneShade = e.hurtTimer > 0 ? '#fecaca' : '#a8a288';

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs (bony)
  pxRect(ctx, -5 - stride * 0.5, -16, 3, 16, boneShade);
  pxRect(ctx, 2 + stride * 0.5, -16, 3, 16, bone);

  // Tattered brown armor skirt / loincloth (matching Image 1 & 2)
  pxRect(ctx, -7, -23, 14, 9, isCaptain ? '#7f1d1d' : isArcher ? '#4c1d95' : '#785028');
  pxRect(ctx, -5, -23, 10, 4, isCaptain ? '#b91c1c' : isArcher ? '#6d28d9' : '#966634');

  // Spine & Ribcage
  pxRect(ctx, -2, -37, 4, 15, boneShade);
  pxRect(ctx, -6, -36, 12, 2.5, bone);
  pxRect(ctx, -5, -32, 10, 2.5, bone);
  pxRect(ctx, -4, -28, 8, 2.5, bone);

  // Skull
  pxRect(ctx, -7, -51, 14, 13, '#231f20');
  pxRect(ctx, -6, -50, 12, 11, bone);
  // Dark eye sockets & teeth
  pxRect(ctx, -3, -46, 3, 3, '#1c1917');
  pxRect(ctx, 2, -46, 3, 3, '#1c1917');
  pxRect(ctx, -2, -41, 6, 2, '#1c1917');

  // Captain helm or Archer hood
  if (isCaptain) {
    pxRect(ctx, -7, -53, 14, 5, '#475569');
    pxRect(ctx, -2, -59, 6, 6, '#dc2626'); // Red plume
  } else if (isArcher) {
    pxRect(ctx, -8, -53, 15, 6, '#5b21b6');
    pxRect(ctx, -8, -48, 4, 10, '#4c1d95');
  }

  // Telegraph glow if about to strike
  const windupGlow = e.windupTimer > 0 && Math.floor(time * 20) % 2 === 0;

  if (isArcher) {
    // Bow
    pxRect(ctx, 7, -40, 3, 20, '#78350f');
    pxRect(ctx, 5, -39, 2, 18, '#e2e8f0');
  } else {
    // Sword arm (right/front)
    const swingAngle = e.attackTimer > 0 ? 0.85 : e.windupTimer > 0 ? -0.65 : 0;
    ctx.save();
    ctx.translate(6, -34);
    ctx.rotate(swingAngle);
    pxRect(ctx, 0, -2, 6, 3, bone);
    // Silver blade (matching Image 1 & 2)
    pxRect(ctx, 5, -14, 3, 15, windupGlow ? '#fef08a' : '#e2e8f0');
    pxRect(ctx, 4, -1, 5, 2, '#475569');
    ctx.restore();

    // Round grey shield (matching Image 2)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(-7, -29, 6, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(-6, -29, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Subtle HP bar above injured multi-HP enemies
  if (!e.dead && e.hp < e.maxHp) {
    const bw = 28;
    const bx = e.x + e.w / 2 - bw / 2;
    const by = e.y - 12;
    pxRect(ctx, bx - 1, by - 1, bw + 2, 5, '#0f172a');
    pxRect(ctx, bx, by, Math.max(0, (bw * e.hp) / e.maxHp), 3, '#ef4444');
  }
}

export function drawProjectile(ctx: CanvasRenderingContext2D, pr: Projectile) {
  ctx.save();
  ctx.translate(pr.x + pr.w / 2, pr.y + pr.h / 2);
  if (pr.vx < 0) ctx.scale(-1, 1);
  // Bone arrow
  pxRect(ctx, -8, -1.5, 14, 3, '#e5e0c8');
  pxRect(ctx, 5, -3, 4, 6, '#94a3b8');
  pxRect(ctx, -10, -3, 3, 6, '#ef4444');
  ctx.restore();
}

export function drawHazard(ctx: CanvasRenderingContext2D, h: Hazard) {
  const count = Math.max(1, Math.floor(h.w / 16));
  for (let i = 0; i < count; i++) {
    const sx = h.x + i * 16;
    const sy = h.y + h.h;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 8, h.y);
    ctx.lineTo(sx + 16, sy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(sx + 4, sy);
    ctx.lineTo(sx + 8, h.y + 3);
    ctx.lineTo(sx + 10, sy);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawParticlesAndTexts(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  texts: FloatingText[]
) {
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const ft of texts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
  }
  ctx.globalAlpha = 1;
}
