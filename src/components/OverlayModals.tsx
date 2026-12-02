import type { HudSnapshot } from '../game/types';

interface OverlayModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onTitle: () => void;
}

export function OverlayModals({
  hud,
  onResume,
  onRestart,
  onNextStage,
  onTitle,
}: OverlayModalsProps) {
  if (
    hud.mode !== 'PAUSED' &&
    hud.mode !== 'GAME_OVER' &&
    hud.mode !== 'STAGE_CLEAR' &&
    hud.mode !== 'VICTORY'
  ) {
    return null;
  }

  const isStageClear = hud.mode === 'STAGE_CLEAR';
  const isVictory = hud.mode === 'VICTORY';
  const isPaused = hud.mode === 'PAUSED';

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c0806]/78 p-4">
      <div
        className={`w-full max-w-md rounded-md border-2 bg-[#1c1512] p-6 sm:p-7 text-center shadow-[0_12px_36px_rgba(0,0,0,0.8)] ${
          isStageClear ? 'border-[#5eead4]' : 'border-[#d6b782]'
        }`}
      >
        <h2
          className={`font-arcade text-4xl sm:text-5xl font-black tracking-wider ${
            isStageClear
              ? 'text-[#5eead4]'
              : isVictory
                ? 'text-[#fde047]'
                : isPaused
                  ? 'text-[#f8f0e3]'
                  : 'text-[#f87171]'
          }`}
        >
          {isStageClear
            ? 'STAGE 1 CLEAR!'
            : isVictory
              ? 'ALL STAGES CLEAR!'
              : isPaused
                ? 'PAUSED'
                : 'GAME OVER'}
        </h2>

        <p className="mt-1.5 text-xs sm:text-sm text-[#cbbba6]">
          {isStageClear
            ? 'The Jungle Perimeter is breached. Push forward into the Abandoned Bio-Lab!'
            : isVictory
              ? 'The Bio-Lab Alpha T-Rex has fallen and the entire facility is secured.'
              : isPaused
                ? `${hud.stageTitle} — take a breather before jumping back into the brawl.`
                : hud.stage === 2
                  ? 'The Bio-Lab mercenaries and specimens overwhelmed you.'
                  : 'The prehistoric pack overwhelmed the street.'}
        </p>

        {/* Clean tabular arcade stat breakdown */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#d6b782]/20 py-3.5 text-center">
          <div>
            <div className="text-[11px] font-semibold text-[#a89782]">Score</div>
            <div className="font-arcade-mono mt-0.5 text-lg font-extrabold text-[#fff4d4]">
              {String(hud.score).padStart(6, '0')}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#a89782]">Enemies KO</div>
            <div className="font-arcade-mono mt-0.5 text-lg font-extrabold text-[#fde047]">
              {hud.kills}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#a89782]">High Score</div>
            <div className="font-arcade-mono mt-0.5 text-lg font-extrabold text-[#4ade80]">
              {String(hud.highScore).padStart(6, '0')}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {isStageClear ? (
            <button
              type="button"
              onClick={onNextStage}
              className="font-arcade cursor-pointer whitespace-nowrap shrink-0 rounded-sm border-2 border-[#6ee7b7] bg-gradient-to-b from-[#0d9488] to-[#0f4c5c] px-7 py-2 text-2xl font-black tracking-wider text-[#ecfdf5] shadow-[0_4px_0_#06282e] active:translate-y-0.5"
            >
              STAGE 2 · BIO-LAB
            </button>
          ) : isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="font-arcade cursor-pointer whitespace-nowrap shrink-0 rounded-sm border-2 border-[#fde047] bg-gradient-to-b from-[#e85d1a] to-[#b52218] px-7 py-2 text-2xl font-black tracking-wider text-[#fff9eb] shadow-[0_4px_0_#4a0d0a] active:translate-y-0.5"
            >
              RESUME
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="font-arcade cursor-pointer whitespace-nowrap shrink-0 rounded-sm border-2 border-[#fde047] bg-gradient-to-b from-[#e85d1a] to-[#b52218] px-7 py-2 text-2xl font-black tracking-wider text-[#fff9eb] shadow-[0_4px_0_#4a0d0a] active:translate-y-0.5"
            >
              {isVictory ? 'PLAY AGAIN' : `RETRY STAGE ${hud.stage}`}
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={onRestart}
              className="font-arcade cursor-pointer whitespace-nowrap shrink-0 rounded-sm border border-[#d6b782]/45 bg-[#2a211c] px-5 py-2 text-xl font-bold tracking-wider text-[#f3e4cc] hover:bg-[#362a24] active:translate-y-0.5"
            >
              RESTART
            </button>
          )}

          <button
            type="button"
            onClick={onTitle}
            className="font-arcade cursor-pointer whitespace-nowrap shrink-0 rounded-sm border border-[#d6b782]/45 bg-[#2a211c] px-5 py-2 text-xl font-bold tracking-wider text-[#f3e4cc] hover:bg-[#362a24] active:translate-y-0.5"
          >
            TITLE SCREEN
          </button>
        </div>
      </div>
    </div>
  );
}
