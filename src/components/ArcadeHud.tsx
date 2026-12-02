import { useEffect, useState } from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { onTRexPortraitReady } from '../game/dinoSprites';
import { onHeroPortraitReady } from '../game/heroSprite';
import type { HudSnapshot } from '../game/types';

interface ArcadeHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onToggleMute: () => void;
}

const FALLBACK_HERO_PORTRAIT_URL = '/src/assets/images/hero_portrait_1795771540896.jpg';
const FALLBACK_TREX_PORTRAIT_URL = '/src/assets/images/trex_boss_portrait_1795771541458.jpg';

export function ArcadeHud({ hud, onPause, onToggleMute }: ArcadeHudProps) {
  const [heroPortraitUrl, setHeroPortraitUrl] = useState<string>(FALLBACK_HERO_PORTRAIT_URL);
  const [trexPortraitUrl, setTrexPortraitUrl] = useState<string>(FALLBACK_TREX_PORTRAIT_URL);
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [bossImgErr, setBossImgErr] = useState(false);

  useEffect(() => {
    const offHero = onHeroPortraitReady((url) => {
      setHeroPortraitUrl(url);
      setHeroImgErr(false);
    });
    const offTrex = onTRexPortraitReady((url) => {
      setTrexPortraitUrl(url);
      setBossImgErr(false);
    });
    return () => {
      offHero();
      offTrex();
    };
  }, []);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hpCritical = hpPct <= 28;

  const bossPct = hud.boss ? Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100)) : 0;
  const enemyPct = hud.activeEnemy
    ? Math.max(0, Math.min(100, (hud.activeEnemy.hp / hud.activeEnemy.maxHp) * 100))
    : 0;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2 sm:p-3.5">
      {/* Top Arcade Status Strip */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* LEFT CLUSTER: Player Portrait + Health Bar + Equipped Weapon */}
        <div className="flex items-start gap-2 sm:gap-2.5 min-w-0">
          {/* Hero Portrait */}
          <div className="relative h-11 w-11 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-sm border-2 border-[#c9b79c] bg-[#1c1714] shadow-[0_3px_0_#0b0807]">
            {!heroImgErr ? (
              <img
                src={heroPortraitUrl}
                alt="Jack hero portrait"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgErr(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#33231c] font-arcade text-xl font-black text-[#f59e0b]">
                J
              </div>
            )}
          </div>

          {/* Name, Health Bar & Weapon */}
          <div className="flex flex-col gap-1 min-w-[138px] sm:min-w-[196px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-arcade text-lg sm:text-2xl font-black leading-none tracking-wider text-[#fff4d4] drop-shadow-[0_2px_0_#140d0a]">
                JACK
              </span>
              <span
                className={`font-arcade-mono text-[11px] sm:text-xs font-extrabold leading-none ${
                  hpCritical ? 'text-[#f87171]' : 'text-[#fde68a]'
                } drop-shadow-[0_1px_0_#140d0a]`}
              >
                HP {hud.hp}/{hud.maxHp}
              </span>
            </div>

            {/* Classic 90s CPS-1 Health Meter */}
            <div className="relative h-3.5 sm:h-4 w-full overflow-hidden border-2 border-[#140d0a] bg-[#3b1212] shadow-[0_2px_0_rgba(0,0,0,0.65)]">
              <div
                className={`h-full transition-[width] duration-150 ${
                  hpCritical
                    ? 'bg-gradient-to-b from-[#f87171] to-[#dc2626]'
                    : 'bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#ca8a04]'
                }`}
                style={{ width: `${hpPct}%` }}
              />
              {/* Crisp top gloss line */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-white/35" />
            </div>

            {/* Secondary inline text row: Weapon / Special status (no pills!) */}
            <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold tracking-wide text-[#f3e4cc] drop-shadow-[0_1px_0_#140d0a]">
              {hud.weapon ? (
                <span className="font-arcade-mono text-[#fde047]">
                  {hud.weapon.type === 'pipe' ? 'IRON PIPE' : 'PISTOL'} {hud.weapon.uses}/{hud.weapon.maxUses}
                </span>
              ) : (
                <span className="text-[#d6c7b2]">FISTS</span>
              )}
              <span aria-hidden="true" className="text-[#a89882]">·</span>
              <span className={hud.specialReady ? 'text-[#fb923c]' : 'text-[#94a3b8]'}>
                {hud.specialReady ? 'SPIN READY' : 'SPIN RECOVER'}
              </span>
            </div>
          </div>
        </div>

        {/* CENTER CLUSTER: Score, Wave, Combo */}
        <div className="flex flex-col items-center text-center shrink-0">
          <div className="font-arcade-mono text-sm sm:text-xl font-extrabold leading-none tracking-wider text-[#fff9eb] drop-shadow-[0_2px_0_#140d0a]">
            {String(hud.score).padStart(6, '0')}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold tracking-wider text-[#f3d18d] drop-shadow-[0_1px_0_#140d0a]">
            <span className={hud.stage === 2 ? 'text-[#5eead4]' : 'text-[#fde68a]'}>
              STAGE {hud.stage}
            </span>
            <span aria-hidden="true">·</span>
            <span>WAVE {hud.waveIndex}/{hud.totalWaves}</span>
            <span aria-hidden="true">·</span>
            <span className="font-arcade-mono">HI {String(hud.highScore).padStart(6, '0')}</span>
          </div>
          {hud.comboCount >= 2 && (
            <div className="mt-1 font-arcade text-xl sm:text-2xl font-black leading-none tracking-wider text-[#fbbf24] drop-shadow-[0_2px_0_#140d0a]">
              {hud.comboCount} HIT COMBO!
            </div>
          )}
        </div>

        {/* RIGHT CLUSTER: Boss Health Bar (or Active Enemy Bar) + Pause & Mute Controls */}
        <div className="flex items-start justify-end gap-2 sm:gap-2.5">
          {/* Boss Health Bar during T-Rex Fight */}
          {hud.boss ? (
            <div className="flex items-start gap-2">
              <div className="flex flex-col items-end gap-1 min-w-[138px] sm:min-w-[210px]">
                <div className="flex w-full items-baseline justify-between gap-2">
                  <span className="font-arcade-mono text-[10px] sm:text-xs font-extrabold text-[#fca5a5] drop-shadow-[0_1px_0_#140d0a]">
                    {hud.boss.hp}/{hud.boss.maxHp}
                  </span>
                  <span className="font-arcade text-lg sm:text-2xl font-black leading-none tracking-wider text-[#ffedd5] drop-shadow-[0_2px_0_#140d0a]">
                    {hud.boss.name}
                    {hud.boss.enraged ? ' · RAGE' : ''}
                  </span>
                </div>
                <div className="relative h-3.5 sm:h-4 w-full overflow-hidden border-2 border-[#140d0a] bg-[#240c0c] shadow-[0_2px_0_rgba(0,0,0,0.7)]">
                  <div
                    className={`ml-auto h-full transition-[width] duration-150 ${
                      hud.boss.enraged
                        ? 'bg-gradient-to-b from-[#fb923c] via-[#ef4444] to-[#991b1b]'
                        : 'bg-gradient-to-b from-[#f87171] via-[#dc2626] to-[#7f1d1d]'
                    }`}
                    style={{ width: `${bossPct}%` }}
                  />
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-white/30" />
                </div>
              </div>

              <div className="relative h-11 w-11 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-sm border-2 border-[#ef4444] bg-[#1c100f] shadow-[0_3px_0_#0b0807]">
                {!bossImgErr ? (
                  <img
                    src={trexPortraitUrl}
                    alt="Apex T-Rex boss portrait"
                    referrerPolicy="no-referrer"
                    onError={() => setBossImgErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#421515] font-arcade text-xl font-black text-[#fca5a5]">
                    T
                  </div>
                )}
              </div>
            </div>
          ) : hud.activeEnemy ? (
            <div className="hidden sm:flex flex-col items-end gap-1 min-w-[140px]">
              <div className="flex w-full items-baseline justify-between gap-2">
                <span className="font-arcade-mono text-[10px] font-bold text-[#fed7aa] drop-shadow-[0_1px_0_#140d0a]">
                  {hud.activeEnemy.hp}/{hud.activeEnemy.maxHp}
                </span>
                <span className="font-arcade text-base font-black leading-none tracking-wider text-[#fef3c7] drop-shadow-[0_1px_0_#140d0a]">
                  {hud.activeEnemy.name}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden border border-[#140d0a] bg-[#2c1212]">
                <div
                  className="ml-auto h-full bg-gradient-to-b from-[#fb923c] to-[#ea580c] transition-[width] duration-100"
                  style={{ width: `${enemyPct}%` }}
                />
              </div>
            </div>
          ) : null}

          {/* Interactive Mute & Pause Buttons */}
          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#c9b79c]/45 bg-[#18120f]/85 text-[#f7ebd9] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#f59e0b]"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#c9b79c]/45 bg-[#18120f]/85 text-[#f7ebd9] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#f59e0b]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Flashing Arcade "GO ->" Arrow on Right Edge when Wave Cleared */}
      {hud.showGoArrow && (
        <div className="animate-go-arrow pointer-events-none absolute right-3 sm:right-6 top-1/3 flex items-center gap-1">
          <svg
            viewBox="0 0 132 68"
            className="h-12 w-24 sm:h-16 sm:w-32 drop-shadow-[0_4px_0_#140d0a]"
            role="status"
            aria-label="Go right to next wave"
          >
            <polygon
              points="4,16 74,16 74,4 128,34 74,64 74,52 4,52"
              fill="#facc15"
              stroke="#140d0a"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <polygon points="10,22 76,22 76,14 114,34 76,54 76,46 10,46" fill="#ea580c" opacity="0.28" />
            <text
              x="44"
              y="44"
              textAnchor="middle"
              fontFamily="'Big Shoulders Display', Impact, sans-serif"
              fontWeight="900"
              fontSize="34"
              letterSpacing="2"
              fill="#b91c1c"
              stroke="#fffbeb"
              strokeWidth="2.2"
              paintOrder="stroke"
            >
              GO
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}
