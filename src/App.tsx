import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeHud } from './components/ArcadeHud';
import { OverlayModals } from './components/OverlayModals';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { BeatEmUpEngine } from './game/engine';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'TITLE',
  stage: 1,
  stageTitle: 'Stage 1 · Jungle Perimeter',
  score: 0,
  highScore: 0,
  hp: 100,
  maxHp: 100,
  weapon: null,
  specialReady: true,
  comboCount: 0,
  waveIndex: 1,
  totalWaves: 5,
  waveName: 'Sector 01 · Broken Overpass',
  showGoArrow: false,
  activeEnemy: null,
  boss: null,
  stageProgress: 0,
  kills: 0,
  muted: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BeatEmUpEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      setIsPortraitMobile(window.innerWidth < 640 && window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BeatEmUpEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewGame();
  }, []);

  const handleStartStage2 = useCallback(() => {
    engineRef.current?.startStage2();
  }, []);

  const handleNextStage = useCallback(() => {
    engineRef.current?.continueToNextStage();
  }, []);

  const handleRestart = useCallback(() => {
    if (hud.mode === 'VICTORY') {
      engineRef.current?.startNewGame();
    } else {
      engineRef.current?.restartCurrentStage();
    }
  }, [hud.mode]);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleTouchMove = useCallback((dx: number, dy: number) => {
    engineRef.current?.setTouchMove(dx, dy);
  }, []);

  const handleAttack = useCallback(() => {
    engineRef.current?.triggerAttack();
  }, []);

  const handleJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handleSpecial = useCallback(() => {
    engineRef.current?.triggerSpecial();
  }, []);

  return (
    <main className="relative flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#0e0b0a] select-none touch-none">
      {/* Isolated 16:9 Arcade Viewport Canvas Container (never re-rendered by HUD state) */}
      <div className="relative flex h-full w-full items-center justify-center">
        <canvas
          ref={canvasRef}
          className="h-full w-full max-h-full max-w-full object-contain"
        />
      </div>

      {/* Title Screen */}
      {hud.mode === 'TITLE' && (
        <TitleScreen
          highScore={hud.highScore}
          muted={hud.muted}
          onStart={handleStart}
          onStartStage2={handleStartStage2}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active Arcade HUD & Responsive Touch Controls */}
      {hud.mode !== 'TITLE' && (
        <>
          <ArcadeHud
            hud={hud}
            onPause={handlePause}
            onToggleMute={handleToggleMute}
          />
          {hud.mode === 'PLAYING' && (
            <TouchControls
              specialReady={hud.specialReady}
              onMove={handleTouchMove}
              onAttack={handleAttack}
              onJump={handleJump}
              onSpecial={handleSpecial}
            />
          )}
        </>
      )}

      {/* Pause / Stage Clear / Victory / Game Over Modals */}
      <OverlayModals
        hud={hud}
        onResume={handlePause}
        onRestart={handleRestart}
        onNextStage={handleNextStage}
        onTitle={handleTitle}
      />

      {/* Non-blocking mobile portrait landscape suggestion */}
      {isPortraitMobile && (
        <div className="pointer-events-none fixed inset-x-0 top-1/2 z-40 -translate-y-1/2 flex justify-center px-4">
          <div className="rounded-sm border border-[#fde047]/60 bg-[#140e0c]/90 px-4 py-2 text-center text-xs font-semibold text-[#fde68a] shadow-lg">
            Rotate device to landscape for the full arcade highway view
          </div>
        </div>
      )}
    </main>
  );
}
