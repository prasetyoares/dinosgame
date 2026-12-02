import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  highScore: number;
  muted: boolean;
  onStart: () => void;
  onStartStage2: () => void;
  onToggleMute: () => void;
}

const TITLE_ART_URL = '/src/assets/images/title_key_art_1795771539770.jpg';

export function TitleScreen({
  highScore,
  muted,
  onStart,
  onStartStage2,
  onToggleMute,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#160f0d]">
      {/* Full-bleed 90s Arcade Key Art Backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_ART_URL}
          alt="Jurassic Streets post-apocalyptic highway key art"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, #2a162c 0%, #7b2c38 40%, #d96932 78%, #261c17 100%)',
          }}
        />
      )}

      {/* Measured contrast scrim on left & bottom so key art dinosaurs on right stay crisp */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0807]/90 via-[#0d0807]/55 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0807]/90 via-transparent to-[#0d0807]/45" />

      {/* Top utility row: High score readout & Audio toggle */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3 sm:px-8 sm:py-4">
        <div className="font-arcade-mono text-xs sm:text-sm font-bold tracking-wider text-[#f7d98c]">
          HIGH SCORE {String(highScore).padStart(6, '0')}
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="flex h-10 w-10 items-center justify-center rounded-md border border-[#f5d08a]/30 bg-[#1a1310]/85 text-[#f8f0e3] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#f59e0b]"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Left-Aligned Hero Title Lockup + Primary CTA */}
      <div className="relative z-10 flex flex-1 flex-col justify-center px-5 sm:px-10 md:px-14 max-w-2xl">
        {/* Bespoke inline SVG 90s Capcom-style metallic chrome & flame Title Lockup */}
        <svg
          viewBox="0 0 540 168"
          className="w-full max-w-[440px] sm:max-w-[500px] drop-shadow-[0_8px_18px_rgba(0,0,0,0.85)]"
          role="img"
          aria-label="Jurassic Streets"
        >
          <defs>
            <linearGradient id="arcadeGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7cc" />
              <stop offset="42%" stopColor="#f7b733" />
              <stop offset="68%" stopColor="#e65c1c" />
              <stop offset="100%" stopColor="#9e1b1b" />
            </linearGradient>
            <linearGradient id="arcadeSteel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
          </defs>
          {/* Slanted red speed bar behind subtitle */}
          <polygon points="14,104 422,104 406,154 2,154" fill="#991b1b" stroke="#140d0a" strokeWidth="5" />
          <polygon points="20,109 415,109 409,116 17,116" fill="#f59e0b" opacity="0.85" />
          {/* Main Wordmark */}
          <text
            x="10"
            y="88"
            fontFamily="'Big Shoulders Display', Impact, sans-serif"
            fontWeight="900"
            fontSize="102"
            letterSpacing="4"
            fill="url(#arcadeGold)"
            stroke="#140d0a"
            strokeWidth="9"
            paintOrder="stroke"
          >
            JURASSIC
          </text>
          {/* Secondary Wordmark */}
          <text
            x="28"
            y="147"
            fontFamily="'Big Shoulders Display', Impact, sans-serif"
            fontWeight="900"
            fontSize="54"
            letterSpacing="12"
            fill="url(#arcadeSteel)"
            stroke="#140d0a"
            strokeWidth="6"
            paintOrder="stroke"
          >
            STREETS
          </text>
        </svg>

        <p className="mt-2 sm:mt-3 max-w-md text-xs sm:text-sm md:text-base font-medium leading-snug text-[#f3e5d0]/90">
          Fight through Stage 1 Jungle Perimeter and Stage 2 Abandoned Bio-Lab against rogue
          mercenaries, prehistoric predators, and the Apex T-Rex.
        </p>

        <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onStart}
            className="font-arcade cursor-pointer whitespace-nowrap shrink-0 rounded-md border-2 border-[#ffe28a] bg-gradient-to-b from-[#e85d1a] to-[#b52218] px-7 py-2.5 sm:px-9 sm:py-3 text-2xl sm:text-3xl font-black tracking-wider text-[#fff9eb] shadow-[0_6px_0_#4a0d0a,0_12px_24px_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-1 focus-visible:outline-2 focus-visible:outline-[#ffe28a]"
          >
            START GAME
          </button>

          <button
            type="button"
            onClick={onStartStage2}
            className="font-arcade cursor-pointer whitespace-nowrap shrink-0 rounded-md border-2 border-[#6ee7b7] bg-gradient-to-b from-[#0d9488] to-[#0f4c5c] px-5 py-2.5 sm:px-7 sm:py-3 text-xl sm:text-2xl font-black tracking-wider text-[#ecfdf5] shadow-[0_6px_0_#06282e,0_12px_24px_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-1 focus-visible:outline-2 focus-visible:outline-[#6ee7b7]"
          >
            STAGE 2 · BIO-LAB
          </button>
        </div>
      </div>

      {/* Single flat control-hint line at bottom */}
      <div className="relative z-10 px-5 py-2.5 sm:px-10 sm:py-3.5 text-[11px] sm:text-xs font-medium tracking-wide text-[#e5d5be]/85">
        <span className="hidden sm:inline">
          WASD / Arrows Move · J / Z Attack · K / Space Jump · L / X Special · Esc Pause
        </span>
        <span className="sm:hidden">
          Left Thumb Joystick Move · Right Buttons Attack, Jump &amp; Special
        </span>
      </div>
    </div>
  );
}
