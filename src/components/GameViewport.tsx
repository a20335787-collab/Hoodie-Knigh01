import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  RotateCcw,
  Sword,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Settings,
  X,
} from 'lucide-react';
import { sound } from '../game/audio';
import { GameEngine } from '../game/engine';
import { LEVELS, VIRTUAL_H } from '../game/levels';
import { GameState, HudSnapshot, InputState } from '../game/types';

function PixelHeartIcon() {
  return (
    <svg
      viewBox="0 0 12 10"
      className="w-8 h-7 shrink-0 drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        d="M2 0h3v1h2V0h3v1h1v4h-1v1H9v1H8v1H7v1H5V8H4V7H3V6H2V5H1V1h1V0z"
        fill="#1e0709"
      />
      <path
        d="M2 1h3v1h2V1h3v4H9v1H8v1H7v1H5V7H4V6H3V5H2V1z"
        fill="#ef233c"
      />
      <rect x="3" y="2" width="2" height="1" fill="#ff99a8" />
      <rect x="2" y="3" width="1" height="1" fill="#ff99a8" />
    </svg>
  );
}

function PixelCoinIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-7 h-7 shrink-0 drop-shadow-[0_2px_0_rgba(0,0,0,0.45)]"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="7.5" fill="#4f2c04" />
      <circle cx="8" cy="8" r="6.5" fill="#e5940c" />
      <circle cx="8" cy="8" r="5" fill="#ffd82b" />
      <line x1="4.5" y1="11.5" x2="11.5" y2="4.5" stroke="#ffffff" strokeWidth="1.6" />
    </svg>
  );
}

export const GameViewport: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>({
    hp: 5,
    maxHp: 5,
    coins: 0,
    score: 0,
    stageIndex: 0,
    stageTotal: LEVELS.length,
    stageName: LEVELS[0].name,
    enemiesRemaining: 5,
  });
  const [muted, setMuted] = useState(false);
  const [soundVolume, setSoundVolume] = useState(80);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedStage, setSelectedStage] = useState(0);
  const showSettingsRef = useRef(false);
  const selectedStageRef = useRef(0);

  useEffect(() => {
    showSettingsRef.current = showSettings;
  }, [showSettings]);

  useEffect(() => {
    selectedStageRef.current = selectedStage;
  }, [selectedStage]);

  // Starting loading screen state
  const [showLoading, setShowLoading] = useState(true);
  const [loadingFading, setLoadingFading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const showLoadingRef = useRef(true);

  // Viewport tracking for automatic forced landscape without any permission or rotate icons
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const [isTouchDevice, setIsTouchDevice] = useState(false);

  // Live input state ref (zero React re-renders per frame)
  const keysRef = useRef({
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
    attackJustPressed: false,
  });

  // Multi-touch pointer tracking per action
  const pointerActionsRef = useRef<Map<number, 'left' | 'right' | 'jump' | 'attack'>>(new Map());
  const [activeTouchBtns, setActiveTouchBtns] = useState({
    left: false,
    right: false,
    jump: false,
    attack: false,
  });

  useEffect(() => {
    const updateSize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    const coarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
    setIsTouchDevice(Boolean(coarse));

    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, []);

  // Preload game artwork & run smooth starting loading screen progress
  useEffect(() => {
    let cancelled = false;
    let assetsReady = false;
    let loadedCount = 0;
    const assetUrls = [
      '/assets/aistudio/file_00000000e00081f88dff5709195906e4_fa644ca5.png',
      '/assets/aistudio/file_00000000297481fab67453977b4968c8_db9e70e6.png',
      '/assets/aistudio/1796119045630_49f4951b.png',
      '/assets/aistudio/file_00000000d3f88212a5b0fdd354382453_e913be50.png',
      '/assets/hero-character.png',
      '/assets/hero-sword.png',
    ];

    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= assetUrls.length) {
        assetsReady = true;
      }
    };

    assetUrls.forEach((src) => {
      const img = new Image();
      img.onload = markLoaded;
      img.onerror = markLoaded;
      img.src = src;
    });

    const start = performance.now();
    const minDuration = 5500;
    let rafId = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - start;
      const timeProgress = Math.min(1, elapsed / minDuration);
      const eased = 1 - Math.pow(1 - timeProgress, 1.35);
      const cap = assetsReady ? 100 : 92;
      const pct = Math.min(cap, Math.round(eased * 100));
      setLoadProgress(pct);

      if (pct >= 100 && assetsReady) {
        setLoadingFading(true);
        window.setTimeout(() => {
          if (!cancelled) {
            showLoadingRef.current = false;
            setShowLoading(false);
          }
        }, 420);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Initialize game engine & 60fps loop
  useEffect(() => {
    const engine = new GameEngine(
      (nextState) => setGameState(nextState),
      (nextHud) => setHud(nextHud)
    );
    engineRef.current = engine;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const k = keysRef.current;
      const input: InputState = {
        left: k.left,
        right: k.right,
        jumpPressed: k.jumpJustPressed,
        jumpHeld: k.jumpHeld,
        attackPressed: k.attackJustPressed,
      };
      k.jumpJustPressed = false;
      k.attackJustPressed = false;

      engine.update(dt, input);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          engine.render(ctx);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      sound.unlock();
      const code = e.code;
      const k = keysRef.current;

      if (showLoadingRef.current) return;

      if (showSettingsRef.current) {
        if (code === 'Escape') {
          setShowSettings(false);
        }
        return;
      }

      if (engineRef.current?.state === 'TITLE_MENU' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        if (selectedStageRef.current === 0) {
          engineRef.current.startNewGame();
        } else {
          engineRef.current.loadStage(selectedStageRef.current, true);
          engineRef.current.setState('PLAYING');
        }
        return;
      }

      if (code === 'ArrowLeft' || code === 'KeyA') {
        k.left = true;
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        k.right = true;
      } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        e.preventDefault();
        if (!k.jumpHeld) k.jumpJustPressed = true;
        k.jumpHeld = true;
      } else if (code === 'KeyJ' || code === 'KeyK' || code === 'KeyZ' || code === 'KeyX' || code === 'Enter') {
        k.attackJustPressed = true;
      } else if (code === 'Escape' || code === 'KeyP') {
        const eng = engineRef.current;
        if (!eng) return;
        if (eng.state === 'PLAYING') eng.setState('PAUSED');
        else if (eng.state === 'PAUSED') eng.setState('PLAYING');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const k = keysRef.current;
      if (code === 'ArrowLeft' || code === 'KeyA') k.left = false;
      else if (code === 'ArrowRight' || code === 'KeyD') k.right = false;
      else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') k.jumpHeld = false;
    };

    const onBlur = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
      keysRef.current.jumpHeld = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const syncTouchActions = useCallback(() => {
    let left = false;
    let right = false;
    let jump = false;
    let attack = false;

    for (const act of pointerActionsRef.current.values()) {
      if (act === 'left') left = true;
      if (act === 'right') right = true;
      if (act === 'jump') jump = true;
      if (act === 'attack') attack = true;
    }

    keysRef.current.left = left;
    keysRef.current.right = right;
    keysRef.current.jumpHeld = jump;
    setActiveTouchBtns({ left, right, jump, attack });
  }, []);

  const handleTouchActionDown = useCallback(
    (action: 'left' | 'right' | 'jump' | 'attack') => (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      sound.unlock();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture unsupported
      }

      const prevJump = keysRef.current.jumpHeld;
      pointerActionsRef.current.set(e.pointerId, action);
      if (action === 'jump' && !prevJump) {
        keysRef.current.jumpJustPressed = true;
      }
      if (action === 'attack') {
        keysRef.current.attackJustPressed = true;
      }
      syncTouchActions();
    },
    [syncTouchActions]
  );

  const handleTouchActionUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      pointerActionsRef.current.delete(e.pointerId);
      syncTouchActions();
    },
    [syncTouchActions]
  );

  // Determine automatic forced landscape geometry:
  // If portrait (h > w), rotate stage 90deg and swap dimensions so game ALWAYS fills screen in landscape
  // with ZERO permission dialogs and ZERO rotate icons!
  const isPortrait = viewport.h > viewport.w;
  const stageW = isPortrait ? viewport.h : viewport.w;
  const stageH = isPortrait ? viewport.w : viewport.h;
  const canvasW = Math.max(480, Math.min(1280, Math.round(VIRTUAL_H * (stageW / Math.max(1, stageH)))));

  useEffect(() => {
    engineRef.current?.setViewSize(canvasW);
  }, [canvasW]);

  const containerStyle: React.CSSProperties = isPortrait
    ? {
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: `${stageW}px`,
        height: `${stageH}px`,
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      }
    : {
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
      };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));

  return (
    <div
      style={containerStyle}
      className="bg-[#0d131a] overflow-hidden select-none touch-none flex items-center justify-center"
    >
      {/* Full-bleed Widescreen Canvas Stage */}
      <div className="relative w-full h-full flex items-center justify-center bg-[#5ab4e0]">
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={VIRTUAL_H}
          className="pixel-canvas w-full h-full block"
        />

        {/* In-Game HUD (hidden on Title Menu so menu artwork stays clean) */}
        {gameState !== 'TITLE_MENU' && (
          <>
            {/* Authentic Top-Left HUD (Heart + Green/Maroon Health Bar + Coin Counter) */}
            <div className="pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 z-10 flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <PixelHeartIcon />
                <div className="relative w-36 sm:w-48 h-4 bg-[#4a0e0e] border-2 border-[#161210] shadow-[0_2px_0_rgba(0,0,0,0.45)]">
                  <div
                    className="h-full bg-[#36e32b] transition-[width] duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                  <span className="sr-only">
                    HP: {hud.hp} / {hud.maxHp}
                  </span>
                </div>
                <span className="font-mono-nums text-xs font-bold text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.85)]">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div className="flex items-center gap-2 pl-0.5">
                <PixelCoinIcon />
                <span className="font-mono-nums text-lg sm:text-xl font-bold text-white tracking-tight drop-shadow-[0_2px_0_rgba(0,0,0,0.75)]">
                  {hud.coins}
                </span>
              </div>
            </div>

            {/* Top-Right Clean Stage Telemetry & Functional Controls */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 flex items-center gap-3">
              <div className="hidden xs:flex items-center gap-2 text-xs sm:text-sm font-semibold text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.8)]">
                <span>
                  Stage {hud.stageIndex + 1}/{hud.stageTotal}
                </span>
                <span aria-hidden="true">·</span>
                <span>{hud.stageName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums">Score {hud.score}</span>
              </div>

              {gameState === 'PLAYING' && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.setState('PAUSED')}
                  aria-label="Pause game"
                  className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-950/60 hover:bg-slate-950/80 text-white border border-white/20 backdrop-blur-xs transition-colors cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        )}

        {/* On-Screen Landscape Touch Controls (Always active on touch/mobile or small viewports during play) */}
        {gameState === 'PLAYING' && (isTouchDevice || stageW < 1024) && (
          <>
            {/* Bottom-Left Movement Pad */}
            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-3">
              <button
                type="button"
                aria-label="Move Left"
                onPointerDown={handleTouchActionDown('left')}
                onPointerUp={handleTouchActionUp}
                onPointerCancel={handleTouchActionUp}
                onPointerLeave={handleTouchActionUp}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border-2 transition-transform ${
                  activeTouchBtns.left
                    ? 'scale-95 bg-white/35 border-white text-white'
                    : 'bg-slate-950/45 border-white/35 text-white/90'
                } backdrop-blur-xs`}
              >
                <ChevronLeft className="w-8 h-8" />
              </button>

              <button
                type="button"
                aria-label="Move Right"
                onPointerDown={handleTouchActionDown('right')}
                onPointerUp={handleTouchActionUp}
                onPointerCancel={handleTouchActionUp}
                onPointerLeave={handleTouchActionUp}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border-2 transition-transform ${
                  activeTouchBtns.right
                    ? 'scale-95 bg-white/35 border-white text-white'
                    : 'bg-slate-950/45 border-white/35 text-white/90'
                } backdrop-blur-xs`}
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </div>

            {/* Bottom-Right Action Buttons (Attack & Jump) */}
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-3">
              <button
                type="button"
                aria-label="Sword Attack"
                onPointerDown={handleTouchActionDown('attack')}
                onPointerUp={handleTouchActionUp}
                onPointerCancel={handleTouchActionUp}
                onPointerLeave={handleTouchActionUp}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center border-2 transition-transform ${
                  activeTouchBtns.attack
                    ? 'scale-95 bg-amber-400/70 border-amber-200 text-slate-950'
                    : 'bg-amber-500/45 border-amber-300/60 text-white'
                } backdrop-blur-xs`}
              >
                <Sword className="w-7 h-7" />
              </button>

              <button
                type="button"
                aria-label="Jump"
                onPointerDown={handleTouchActionDown('jump')}
                onPointerUp={handleTouchActionUp}
                onPointerCancel={handleTouchActionUp}
                onPointerLeave={handleTouchActionUp}
                className={`w-16 h-16 sm:w-18 sm:h-18 rounded-2xl flex items-center justify-center border-2 transition-transform ${
                  activeTouchBtns.jump
                    ? 'scale-95 bg-emerald-400/75 border-emerald-200 text-slate-950'
                    : 'bg-emerald-500/45 border-emerald-300/60 text-white'
                } backdrop-blur-xs`}
              >
                <ArrowUp className="w-8 h-8" />
              </button>
            </div>
          </>
        )}

        {/* PROFESSIONAL FULL-SCREEN START GAME MENU */}
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 z-30 bg-[#0d131a]">
            {/* Full-screen exact menu hero artwork */}
            <img
              src="/assets/aistudio/file_00000000d3f88212a5b0fdd354382453_e913be50.png"
              alt="Hoodie Knight Valley Odyssey Menu"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center select-none pointer-events-none"
            />

            {/* Subtle top & bottom edge scrims keeping the center hero 100% vivid and unobstructed */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-slate-950/65 via-slate-950/20 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

            {/* Top-Left Game Title */}
            <div className="pointer-events-none absolute top-4 left-4 sm:top-6 sm:left-8">
              <h1 className="font-display text-xl sm:text-3xl font-bold text-white tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                Hoodie Knight
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-amber-300 drop-shadow-[0_1.5px_4px_rgba(0,0,0,0.9)]">
                Valley Odyssey
              </p>
            </div>

            {/* Top-Right Settings Option */}
            <div className="absolute top-4 right-4 sm:top-6 sm:right-8">
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.click();
                  setShowSettings(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-950/75 hover:bg-slate-900/90 active:scale-[0.97] text-white text-xs sm:text-sm font-semibold border border-white/25 backdrop-blur-xs shadow-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Settings className="w-4 h-4 text-amber-300" />
                <span>Settings</span>
              </button>
            </div>

            {/* Bottom-Left Stage Selection Strip */}
            <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-8 flex flex-wrap items-center gap-1.5 bg-slate-950/70 border border-white/15 rounded-lg p-1 backdrop-blur-xs shadow-lg">
              {LEVELS.map((lvl, idx) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => {
                    sound.unlock();
                    sound.click();
                    setSelectedStage(idx);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedStage === idx
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  Stage {lvl.id}
                </button>
              ))}
            </div>

            {/* Bottom-Right Professional Play Button */}
            <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-8">
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.click();
                  if (selectedStage === 0) {
                    engineRef.current?.startNewGame();
                  } else {
                    engineRef.current?.loadStage(selectedStage, true);
                    engineRef.current?.setState('PLAYING');
                  }
                }}
                className="inline-flex items-center justify-center px-8 py-3 sm:px-10 sm:py-3.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 active:scale-[0.97] text-slate-950 font-display font-bold text-xl sm:text-2xl border-2 border-amber-100/80 shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Play</span>
              </button>
            </div>
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {gameState === 'PAUSED' && (
          <div
            onClick={() => engineRef.current?.setState('PLAYING')}
            className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xs rounded-xl bg-slate-900/95 border border-white/15 p-6 text-center shadow-2xl"
            >
              <button
                type="button"
                aria-label="Close pause menu"
                onClick={() => engineRef.current?.setState('PLAYING')}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h2 className="font-display text-2xl font-bold text-white">Game Paused</h2>
              <div className="mt-5 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    pointerActionsRef.current.clear();
                    syncTouchActions();
                    engineRef.current?.setState('TITLE_MENU');
                  }}
                  className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-bold text-sm shadow-md transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Back Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SOUND SETTINGS MODAL */}
        {showSettings && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-xl bg-slate-900 border border-white/15 p-5 sm:p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">Settings</h2>
                <button
                  type="button"
                  aria-label="Close settings"
                  onClick={() => setShowSettings(false)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-5 flex flex-col gap-4">
                {/* Sound On / Off */}
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">Sound Effects</p>
                    <p className="text-xs text-slate-400">Game audio and combat chimes</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextMuted = !muted;
                      sound.muted = nextMuted;
                      setMuted(nextMuted);
                      if (!nextMuted) {
                        sound.unlock();
                        sound.click();
                      }
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      !muted
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-800 text-slate-300 border-white/15'
                    }`}
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    <span>{muted ? 'Off' : 'On'}</span>
                  </button>
                </div>

                {/* Master Sound Volume Slider */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-sm">
                    <label htmlFor="sound-volume-slider" className="font-semibold text-white">
                      Sound Volume
                    </label>
                    <span className="font-mono-nums text-xs font-bold text-amber-300">
                      {muted ? '0%' : `${soundVolume}%`}
                    </span>
                  </div>
                  <input
                    id="sound-volume-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={muted ? 0 : soundVolume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSoundVolume(val);
                      sound.masterVolume = val / 100;
                      const shouldMute = val === 0;
                      sound.muted = shouldMute;
                      setMuted(shouldMute);
                    }}
                    onPointerUp={() => {
                      if (!sound.muted && sound.masterVolume > 0) {
                        sound.unlock();
                        sound.coin();
                      }
                    }}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    setShowSettings(false);
                  }}
                  className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE CLEAR OVERLAY */}
        {gameState === 'STAGE_CLEAR' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-xl bg-slate-900/95 border border-emerald-400/30 p-6 text-center shadow-2xl">
              <p className="text-xs font-semibold text-emerald-400">Stage Complete</p>
              <h2 className="font-display text-2xl font-bold text-white mt-1">{hud.stageName} Cleared</h2>
              <div className="mt-3 flex items-center justify-center gap-4 text-sm text-slate-200 font-mono-nums">
                <span>Coins: {hud.coins}</span>
                <span aria-hidden="true">·</span>
                <span>Score: {hud.score}</span>
              </div>
              <div className="mt-5 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => engineRef.current?.nextStage()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
                >
                  Next Stage
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER OVERLAY */}
        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-xl bg-slate-900/95 border border-rose-500/30 p-6 text-center shadow-2xl">
              <p className="text-xs font-semibold text-rose-400">Defeated</p>
              <h2 className="font-display text-2xl font-bold text-white mt-1">Game Over</h2>
              <p className="mt-2 text-sm text-slate-300 font-mono-nums">
                Coins: {hud.coins} · Score: {hud.score}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.restartCurrentStage()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Retry Stage
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-white/15 cursor-pointer"
                >
                  Play Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VICTORY OVERLAY */}
        {gameState === 'VICTORY' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-xl bg-slate-900/95 border border-amber-400/40 p-6 text-center shadow-2xl">
              <p className="text-xs font-semibold text-amber-400">All Stages Conquered</p>
              <h2 className="font-display text-3xl font-bold text-white mt-1">Valley Champion</h2>
              <p className="mt-2 text-sm text-slate-200 font-mono-nums">
                Total Coins: {hud.coins} · Final Score: {hud.score}
              </p>
              <div className="mt-5 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PROFESSIONAL STARTING LOADING SCREEN (Forced Landscape, 100% Exact Splash Artwork) */}
        {showLoading && (
          <div
            className={`absolute inset-0 z-50 bg-[#0d131a] transition-opacity duration-400 ${
              loadingFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <img
              src="/assets/aistudio/file_00000000e00081f88dff5709195906e4_fa644ca5.png"
              alt="Hoodie Knight Valley Odyssey"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center select-none pointer-events-none"
            />

            {/* Measured bottom gradient scrim preserving full clarity of both heroes */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 sm:h-44 bg-gradient-to-t from-slate-950/92 via-slate-950/50 to-transparent" />

            <div className="absolute inset-x-0 bottom-2.5 sm:bottom-4 px-5 sm:px-10 flex flex-col gap-1.5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-lg sm:text-2xl font-bold text-white tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                    Hoodie Knight: Valley Odyssey
                  </h1>
                </div>
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                  <span className="text-slate-200">Loading</span>
                  <span className="font-mono-nums font-bold text-amber-300 w-10 text-right">
                    {loadProgress}%
                  </span>
                </div>
              </div>

              <div className="w-full h-2.5 sm:h-3 rounded-sm bg-slate-950/85 border border-white/25 overflow-hidden shadow-lg">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-[width] duration-75"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>

              {/* Exact Vortex Games Studio PNG logo in pure white with no borders */}
              <div className="flex items-center justify-center pt-0.5">
                <img
                  src="/assets/aistudio/1796119045630_49f4951b.png"
                  alt="Vortex Games Studio"
                  referrerPolicy="no-referrer"
                  className="h-10 sm:h-12 w-auto object-contain select-none pointer-events-none brightness-0 invert"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
